import * as T from 'three';
import {config,patients} from '../../app/routes';
import {record} from '../../copy/record';
import type {Painter,Part,Studio,Triangles} from './contract';

const osei=patients.find(p=>p.data==='osei')!;
const score=record('FI-7',osei).rows[0];
export const pinWords={label:score.key,value:score.value,caption:'Illustrative location'};
const selected='FJ2631 '; // anterior interventricular trunk, a real indexed atlas artery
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
  const m=studio.own(new T.MeshStandardMaterial({color:bright?config.look.accents.flow.color:0x66858d,
    roughness:bright?.4:.52,metalness:.08,emissive:bright?0x718f96:0x33474d,emissiveIntensity:bright?.54:.32}));
  const front={value:28};m.onBeforeCompile=s=>{
    s.vertexShader='varying float arteryStation;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\narteryStation=position.y;');
    s.fragmentShader='varying float arteryStation;uniform float flowFront;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>',
      '#include <clipping_planes_fragment>\nif(arteryStation<flowFront)discard;');
    s.uniforms.flowFront=front;
  };
  studio.followTissueBeat(m,id);
  const mesh=new T.Mesh(g,m);mesh.name=bright?'Selected anterior artery':'Atlas arterial flow layer';studio.group.add(mesh);
  return (v:number)=>{mesh.visible=v>0;front.value=28-92*v};
}
// The replaceable layer implements one input. The branch and pin have their
// own passes: replacing this with the app crest later does not retime them.
const makeFlowLayer=(s:Studio,parts:Artery[],id:string)=>coat(s,parts,id,false);

function pinArt(){
  const c=document.createElement('canvas');c.width=768;c.height=272;const g=c.getContext('2d')!;
  // The actual pin is the right-hand tip; the plate stays off the artery.
  g.lineJoin='round';g.lineCap='round';g.lineWidth=3.5;g.strokeStyle='#bdcecf';g.beginPath();g.moveTo(517,168);g.lineTo(563,168);g.lineTo(715,47);g.stroke();
  g.fillStyle='#182023';g.strokeStyle='#c1d9dc';g.lineWidth=4;g.beginPath();g.arc(724,41,13,0,Math.PI*2);g.fill();g.stroke();
  g.fillStyle='#d5e6e5';g.beginPath();g.arc(724,41,4,0,Math.PI*2);g.fill();
  g.fillStyle='rgba(23,25,24,.98)';g.strokeStyle='#819294';g.lineWidth=2;g.beginPath();g.roundRect(6,74,519,179,10);g.fill();g.stroke();
  g.fillStyle='#f0f0e9';g.font='50px Arial';g.fillText(pinWords.label,28,149);g.textAlign='right';g.font='600 62px Arial';g.fillText(pinWords.value,500,149);
  g.strokeStyle='#4b5553';g.lineWidth=2;g.beginPath();g.moveTo(28,173);g.lineTo(500,173);g.stroke();
  g.textAlign='left';g.fillStyle='#d5dfdd';g.font='46px Arial';g.fillText(pinWords.caption,28,229);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;return map;
}
function makePin(studio:Studio,at:T.Vector3,id:string){
  const tex=studio.own(pinArt()),g=studio.own(new T.PlaneGeometry(1,1));
  // All four corners originate at the same anatomical point. After its live
  // deformation, offset them in view space so the type never twists with it.
  const xy=g.getAttribute('position'),uv=g.getAttribute('uv'),offset:number[]=[];
  for(let i=0;i<xy.count;i++){xy.setXYZ(i,at.x,at.y,at.z);offset.push((uv.getX(i)*768-724)*.115,(uv.getY(i)*272-231)*.115)}
  g.setAttribute('letterMm',new T.Float32BufferAttribute(offset,2));
  const m=studio.own(new T.MeshBasicMaterial({map:tex,transparent:true,opacity:0,depthTest:false,depthWrite:false,toneMapped:false,side:T.DoubleSide}));
  m.onBeforeCompile=s=>{s.vertexShader='attribute vec2 letterMm;varying float pinFacing;\n'+s.vertexShader.replace('#include <project_vertex>',
    '#include <project_vertex>\npinFacing=smoothstep(.03,.24,dot(normalize(normalMatrix*vec3(position.x,(position.y+6.)*.58,position.z)),normalize(-mvPosition.xyz)));gl_Position.xy+=letterMm*length(modelMatrix[0].xyz)*vec2(projectionMatrix[0][0],projectionMatrix[1][1]);');
    s.fragmentShader='varying float pinFacing;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.a*=pinFacing;');};
  studio.followTissueBeat(m,id);const mesh=new T.Mesh(g,m);mesh.name='Illustrative narrowing pin';mesh.frustumCulled=false;mesh.renderOrder=21;studio.group.add(mesh);
  return (v:number)=>{mesh.visible=v>0;m.opacity=v};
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
