import type * as Three from 'three';
import {createHeartFloor} from '../../world/room/heart-floor';
import {createPlates} from './opening-plates';
import {createArtery} from './opening-artery';

// A closed tube, in room coordinates. Its near and far arcs use the same
// depth buffer as the organ: no screen-space masks, second beat or light.
function trace(T:typeof Three){
  const N=576,M=12,pos:number[]=[],uv:number[]=[],indices:number[]=[];
  const pulse=(u:number,at:number)=>{
    const d=(u-at+1.5)%1-.5,points=[[-.055,0],[-.045,1.8],[-.036,0],[-.018,0],[-.011,-2.5],[0,11],[.008,-5.7],[.016,0],[.03,1.8],[.052,0]];
    for(let i=1;i<points.length;i++){const [a,v]=points[i-1],[b,w]=points[i];if(d<a||d>b)continue;const q=(d-a)/(b-a);return v+(w-v)*q*q*(3-2*q);}
    return 0;
  };
  for(let i=0;i<=N;i++){const u=i/N,t=u*2*Math.PI,x=91*Math.cos(t),z=78*Math.sin(t);
    for(let j=0;j<=M;j++){const v=j/M,q=v*2*Math.PI,dx=1.05*Math.cos(q);
      pos.push(x+5.2+dx*Math.cos(t),4+.165*x-.13*z+pulse(u,.604)+1.2*pulse(u,.922)+.87*Math.sin(q),z+dx*Math.sin(t));uv.push(u,v);
      if(i<N&&j<M){const k=i*(M+1)+j,n=k+M+1;indices.push(k,k+1,n,k+1,n+1,n);}}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(indices);g.computeVertexNormals();
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,
    vertexShader:`varying vec3 N,P;varying float arc;void main(){vec4 p=modelViewMatrix*vec4(position,1.);P=p.xyz;N=normalMatrix*normal;arc=uv.x;gl_Position=projectionMatrix*p;}`,
    fragmentShader:`varying vec3 N,P;varying float arc;void main(){vec3 n=normalize(N),v=normalize(-P);
      float rim=pow(1.-abs(dot(n,v)),2.),edge=pow(abs(cos(6.283185*arc)),4.);
      float strip=pow(max(0.,dot(reflect(-v,n),normalize(vec3(-.2,.9,.42)))),8.);
      vec3 silver=mix(vec3(.33,.31,.30),vec3(3.,2.83,2.65),min(1.,.80*rim+.82*strip+.36*edge));
      gl_FragColor=vec4(silver,min(.94,.06+.68*rim+.39*strip+.18*edge));}`});
  const mesh=new T.Mesh(g,m);mesh.name='S-1 circumferential glass trace';return mesh;
}

type Appearance={time:()=>number;instant:()=>boolean;next:()=>void};
// Each submission samples its own wall time. A one-picture-per-second
// renderer can miss the whole 320 ms interval; never prolong the arrival.
export function arrival(){
  let start:number|undefined,finished=false;
  return (visible:boolean,instant:boolean,stamp:number,apply:(a:number)=>void)=>{
    if(!visible)return false;if(finished)return true;
    if(instant){if(start!==undefined)apply(1);return finished=true;}
    start??=stamp;const u=Math.min(1,Math.max(0,(stamp-start)/320));apply(u*(2-u));return finished=u===1;
  };
}
export function create(T:typeof Three,organ:Three.Group,onReady=()=>{},mode?:Appearance){
  let world:Three.Object3D=organ;while(world.parent)world=world.parent;
  const scene=world as Three.Scene,native=organ.getObjectByName('Fused epicardium and outflow walls') as Three.Mesh<Three.BufferGeometry>;
  const rig=organ.parent?.getObjectByName('R4-F study rig');if(!scene.isScene||!native?.isMesh||!rig)throw Error('Missing opening reflection source');
  // The floor helper normally leases visibility, the shell's draw index and
  // a bounce light. Confine ALL of these to its own reflection pass. Borrow
  // the live shader/vertex buffers read-only; the visible organ is never its
  // subject. No new lights in the visitor scene, even for one sample.
  const pass=new T.Scene(),proxy=new T.Group(),rigView=new T.Group(),g=new T.BufferGeometry();
  for(const [k,a] of Object.entries(native.geometry.attributes))g.setAttribute(k,a);
  g.setIndex(native.geometry.index);g.boundingBox=native.geometry.boundingBox?.clone()??null;g.boundingSphere=native.geometry.boundingSphere?.clone()??null;
  const skin=new T.Mesh(g,native.material);skin.name=native.name;skin.userData={...native.userData};
  proxy.add(skin);pass.add(proxy,rigView);rigView.name=rig.name;
  // These existing lights retain their actual parents and matrixWorld. The
  // mirror sees the same lighting/program signature without a new rig.
  rig.traverse(o=>{if((o as Three.Light).isLight)rigView.children.push(o);});
  pass.environment=scene.environment;
  const floor=createHeartFloor(pass,proxy);floor.resolution=256;
  const receiver=pass.getObjectByName('FI-4 rough floor · heart only')!;
  const glass=trace(T);receiver.name='S-1 reflected apex';scene.add(receiver,glass);
  const plates=createPlates(T,scene,undefined,onReady);
  const plateArrival=arrival(),castArrival=arrival();
  let artery:ReturnType<typeof createArtery>|null=null;
  const clip=new T.Vector3(),rim=glass.geometry.getAttribute('position');
  // The helper's own workspace bounce has no path to either main or mirror
  // light lists. Its owner still releases it when the fixture is disposed.
  pass.getObjectByName('Warm floor return')?.removeFromParent();
  glass.visible=false;proxy.matrixAutoUpdate=false;
  const hide=()=>{glass.visible=false;floor.enabled=false;plates.hide();artery?.hide();};
  return {sample(r:Three.WebGLRenderer,c:Three.PerspectiveCamera){
    organ.updateWorldMatrix(true,false);rig.updateWorldMatrix(true,true);
    proxy.matrix.copy(organ.matrixWorld);pass.environment=scene.environment;
    glass.visible=true;glass.scale.setScalar(organ.scale.x);
    if(c.aspect<1.10){
      glass.scale.x*=.79;glass.updateMatrixWorld(true);c.updateWorldMatrix(true,false);
      // Same specimen, different portrait camera crops. Check both edges of
      // the actual rounded loop, leaving 3% on either side at the home eye.
      let span=0;for(let i=0;i<576;i+=12)for(const side of [0,6]){
        clip.fromBufferAttribute(rim,i*13+side).applyMatrix4(glass.matrixWorld).project(c);span=Math.max(span,Math.abs(clip.x));}
      if(span>.94)glass.scale.x*=.94/span;
    }
    plates.sample(organ.scale.x,c);
    // The cast and plates are fixed specimens, including for reduced motion.
    artery??=createArtery(T,scene,undefined,onReady);artery.sample(organ.scale.x,c);
    const instant=mode?.instant()??true,stamp=instant?0:mode!.time();
    const plateDone=plateArrival(plates.visible,instant,stamp,plates.appear);
    const castDone=castArrival(artery.visible,instant,stamp,artery.appear);
    if((plates.visible&&!plateDone)||(artery.visible&&!castDone))mode?.next();
    floor.enabled=true;floor.sample(r,c);return plateDone&&castDone;
  },hide,dispose(){hide();plates.dispose();artery?.dispose();scene.remove(glass,receiver);floor.dispose();glass.geometry.dispose();glass.material.dispose();
    rigView.children.length=0;for(const k of Object.keys(g.attributes))g.deleteAttribute(k);g.setIndex(null);g.dispose();
  }};
}
