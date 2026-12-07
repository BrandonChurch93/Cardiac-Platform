import type * as Three from 'three';
import {readStaticBody} from '../../world/heart/static-body.mjs';
import url from '../opening-plates.jpg';
type Picture=HTMLImageElement|ImageBitmap;
const decode=async()=>{
  const bytes=await readStaticBody(url,26879);
  // Use the same readable-body route as the heart. Unlike a URL-backed
  // Image, this local bitmap cannot import cross-origin pixels into WebGL.
  return createImageBitmap(new Blob([bytes],{type:'image/jpeg'}),{imageOrientation:'flipY',premultiplyAlpha:'none'});
};
const release=(image?:Picture)=>{if(image&&'close' in image)image.close();};

// Six separated solids, in back-to-front order for the home eye. The cut
// images, grazing edges and bevels share one submission; none is a DOM card.
export function createPlates(T:typeof Three,scene:Three.Scene,load:()=>Promise<Picture>=decode,onReady=()=>{}){
  const group=new T.Group();group.name='S-1 six coronal glass plates';group.visible=false;
  const xyz:number[]=[],uv:number[]=[],pane:number[]=[],kind:number[]=[],ix:number[]=[];
  const outline:number[][]=[];
  for(let k=0;k<4;k++)for(let j=0;j<=5;j++){
    const a=(k+j/5)*Math.PI/2;outline.push([(k===0||k===3?1:-1)*12.8+1.2*Math.cos(a),(k<2?1:-1)*13.8+1.2*Math.sin(a)]);
  }
  for(let i=0;i<6;i++){
    const vertex=(x:number,y:number,z:number,mode:number)=>{
      const n=pane.length;xyz.push(x*1.085+(i-2.5)*5.95,y*.955+.135*x-(i-2.5)*.18,z+(i-2.5)*2.85);
      uv.push((i+.005+.99*(x/28+.5))/6,.005+.99*(y/30+.5));pane.push(i);kind.push(mode);return n;
    };
    const ring=(sx:number,sy:number,z:number,k:number)=>outline.map(([x,y])=>vertex(x*sx,y*sy,z,k));
    const wall=(a:number[],b:number[])=>{for(let j=0;j<a.length;j++){const h=(j+1)%a.length;ix.push(a[j],a[h],b[h],a[j],b[h],b[j]);}};
    wall(ring(1,1,0,1),ring(1,1,.23,1));
    wall(ring(1,1,.23,2),ring(.993,.994,.31,2));
    const edge=ring(.993,.994,.311,0),center=vertex(0,0,.311,0);
    for(let j=0;j<edge.length;j++)ix.push(center,edge[j],edge[(j+1)%edge.length]);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('pane',new T.Float32BufferAttribute(pane,1));g.setAttribute('kind',new T.Float32BufferAttribute(kind,1));g.setIndex(ix);g.computeVertexNormals();g.computeBoundingBox();
  const picture=new T.Texture();picture.colorSpace=T.SRGBColorSpace;
  const key=scene.getObjectByName('R4-F study rig')?.getObjectByName('key') as Three.DirectionalLight|undefined;
  const keyDir=key?.getWorldPosition(new T.Vector3()).normalize()??new T.Vector3();
  const mat=new T.ShaderMaterial({transparent:true,depthTest:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    uniforms:{plateMap:{value:picture},arrivalAlpha:{value:1},studio:{value:scene.environment},keyDir:{value:keyDir},keyGain:{value:key?.intensity??0}},vertexShader:`attribute float pane,kind;
      varying float panel,face;varying vec2 tile;varying vec3 posW,nW,xW,yW;
      void main(){panel=pane;face=kind;tile=uv;posW=(modelMatrix*vec4(position,1.)).xyz;
        nW=mat3(modelMatrix)*normal;xW=modelMatrix[0].xyz;yW=modelMatrix[1].xyz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform sampler2D plateMap,studio;uniform vec3 keyDir;uniform float keyGain,arrivalAlpha;
      varying float panel,face;varying vec2 tile;varying vec3 posW,nW,xW,yW;
      float room(vec3 n,vec3 eye){
        vec3 r=reflect(-eye,normalize(n));vec2 uv=vec2(atan(r.z,r.x)*.15915494+.5,asin(clamp(r.y,-1.,1.))*.31830989+.5);
        float e=texture2D(studio,uv).r;return e/(1.+e);
      }
      void main(){
      vec3 eye=normalize(cameraPosition-posW),n=normalize(nW);
      float light=room(n,eye),fres=pow(1.-abs(dot(n,eye)),4.);
      vec3 halfKey=normalize(eye+keyDir);
      if(face>.5){float shine=(face>1.5?.084:.038)+.77*light+.08*fres
          +keyGain*.36*pow(max(0.,dot(n,halfKey)),13.);
        gl_FragColor=vec4(vec3(shine)*vec3(1.,.992,.972),(face>1.5?.79:.47)*arrivalAlpha);return;}
      float cut=texture2D(plateMap,tile).r;
      // The bright wet cut and dark chamber still come from this exact tile.
      // A one-texel local contrast term keeps a bright wall off the lumen.
      float ahead=texture2D(plateMap,tile+vec2(.00070,.00310)).r;
      float cx=texture2D(plateMap,tile+vec2(.0016,0.)).r-texture2D(plateMap,tile-vec2(.0016,0.)).r;
      float cy=texture2D(plateMap,tile+vec2(0.,.0096)).r-texture2D(plateMap,tile-vec2(0.,.0096)).r;
      float tissue=smoothstep(.007,.020,cut);
      vec3 cutN=normalize(n-2.8*(normalize(xW)*cx+normalize(yW)*cy));
      float raised=smoothstep(.045,.30,cut),ridge=clamp(4.*length(vec2(cx,cy)),0.,1.);
      float section=max(0.,cut*(.83+.54*raised)+.26*(cut-ahead))
        +keyGain*.14*raised*ridge*pow(max(0.,dot(cutN,halfKey)),16.);
      vec2 xy=(vec2(tile.x*6.-panel,tile.y)-.5)*vec2(28.,30.)/.99;
      vec2 q=abs(xy)-(vec2(13.902,14.91)-1.19);
      float edge=length(max(q,0.))+min(max(q.x,q.y),0.)-1.19,px=max(.001,fwidth(edge));
      float lip=smoothstep(-1.16*px,-.04*px,edge);
      float blend=smoothstep(-1.5,1.5,q.x-q.y);
      vec2 dir=length(max(q,0.))>.001?normalize(max(q,0.)):normalize(vec2(blend,1.-blend));
      vec3 side=normalize(xW)*dir.x*sign(xy.x)+normalize(yW)*dir.y*sign(xy.y);
      vec3 lipN=normalize(n+.7*side);
      float glint=room(lipN,eye)+.38*keyGain*pow(max(0.,dot(lipN,halfKey)),12.);
      vec3 ink=vec3(section)*vec3(1.,.995,.98);
      float roll=exp(-abs(edge)*1.9)*(.020+.115*glint);
      vec3 glass=vec3(.009+light*.22+fres*.06+roll);
      float crown=step(3.5,panel)*smoothstep(11.9,14.2,xy.y)*keyGain*.14;
      gl_FragColor=vec4(mix(mix(glass,ink,tissue),vec3(.20+.95*glint+crown),lip),
        mix(mix(.46,panel>4.5?.97:.69,tissue),.91,lip)*arrivalAlpha);
    }`});
  const batch=new T.Mesh(g,mat);batch.name='Six atlas sections, beveled edges';group.add(batch);scene.add(group);group.rotation.set(.03,-.40,-.011);
  let live=true,ready=false,decoded:Picture|undefined;
  void load().then(img=>{if(!live){release(img);return;}decoded=img;picture.image=img;picture.needsUpdate=true;ready=true;onReady();},
    e=>{if(live)console.error('S-1 opening plates unavailable:',e);});
  const tmp=new T.Vector3(),lo=g.boundingBox!.min,hi=g.boundingBox!.max;
  return {get visible(){return group.visible;},appear(alpha:number){mat.uniforms.arrivalAlpha.value=alpha;},sample(unit:number,c:Three.PerspectiveCamera){
    group.visible=ready;if(!ready)return;const portrait=c.aspect<1.10;group.scale.setScalar(unit*(portrait?.62:1));group.position.set((portrait?-67:-78.1)*unit,(portrait?-44:-47.4)*unit,7*unit);
    if(portrait){
      c.updateWorldMatrix(true,false);group.updateMatrixWorld(true);let left=1;
      for(const x of [lo.x,hi.x])for(const y of [lo.y,hi.y])for(const z of [lo.z,hi.z])
        left=Math.min(left,tmp.set(x,y,z).applyMatrix4(group.matrixWorld).project(c).x);
      if(left<-.94){const center=tmp.copy(group.position).project(c).x,shift=tmp.copy(group.position);shift.x+=unit;
        const dx=shift.project(c).x-center;if(dx>.00001)group.position.x+=(-.94-left)*unit/dx;}
    }
  },hide(){group.visible=false;},dispose(){live=false;scene.remove(group);g.dispose();mat.dispose();picture.dispose();release(decoded);decoded=undefined;}};
}
