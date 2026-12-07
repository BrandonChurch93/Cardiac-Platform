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
      const n=pane.length;xyz.push(x+i*4.8-12,y-i*.35+.875,z+i*2.7-6.75);
      uv.push((i+.005+.99*(x/28+.5))/6,.005+.99*(y/30+.5));pane.push(i);kind.push(mode);return n;
    };
    const ring=(sx:number,sy:number,z:number,k:number)=>outline.map(([x,y])=>vertex(x*sx,y*sy,z,k));
    const wall=(a:number[],b:number[])=>{for(let j=0;j<a.length;j++){const h=(j+1)%a.length;ix.push(a[j],a[h],b[h],a[j],b[h],b[j]);}};
    wall(ring(1,1,0,1),ring(1,1,.36,1));
    wall(ring(1,1,.36,2),ring(.978,.980,.48,2));
    const edge=ring(.978,.980,.481,0),center=vertex(0,0,.481,0);
    for(let j=0;j<edge.length;j++)ix.push(center,edge[j],edge[(j+1)%edge.length]);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('pane',new T.Float32BufferAttribute(pane,1));g.setAttribute('kind',new T.Float32BufferAttribute(kind,1));g.setIndex(ix);g.computeBoundingBox();
  const picture=new T.Texture();picture.colorSpace=T.SRGBColorSpace;
  const mat=new T.ShaderMaterial({transparent:true,depthTest:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    uniforms:{plateMap:{value:picture},arrivalAlpha:{value:1}},vertexShader:`attribute float pane,kind;varying float panel,face;varying vec2 tile;
      void main(){panel=pane;face=kind;tile=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform sampler2D plateMap;uniform float arrivalAlpha;varying float panel,face;varying vec2 tile;void main(){
      if(face>.5){vec3 tint=face>1.5?vec3(.76,.74,.68):vec3(.32,.33,.31);gl_FragColor=vec4(tint,(face>1.5?.80:.55)*arrivalAlpha);return;}
      vec3 cut=texture2D(plateMap,tile).rgb;
      // Analytic coverage on the real face: a bevel narrower than one
      // sample must thin smoothly instead of vanishing in dashed verticals.
      vec2 xy=(vec2(tile.x*6.-panel,tile.y)-.5)*vec2(28.,30.)/.99;
      vec2 q=abs(xy)-(vec2(13.692,14.7)-1.17);
      float edge=length(max(q,0.))+min(max(q.x,q.y),0.)-1.17,px=max(.001,fwidth(edge));
      float lip=smoothstep(-1.30*px,-.05*px,edge);
      gl_FragColor=vec4(mix(cut*vec3(1.,.992,.96),vec3(.69,.68,.64),lip),
        mix(mix(.71,panel>4.5?.96:.70,smoothstep(.005,.055,cut.r)),.80,lip)*arrivalAlpha);
    }`});
  const batch=new T.Mesh(g,mat);batch.name='Six atlas sections, beveled edges';group.add(batch);scene.add(group);group.rotation.set(.03,-.40,-.025);
  let live=true,ready=false,decoded:Picture|undefined;
  void load().then(img=>{if(!live){release(img);return;}decoded=img;picture.image=img;picture.needsUpdate=true;ready=true;onReady();},
    e=>{if(live)console.error('S-1 opening plates unavailable:',e);});
  const tmp=new T.Vector3(),lo=g.boundingBox!.min,hi=g.boundingBox!.max;
  return {get visible(){return group.visible;},appear(alpha:number){mat.uniforms.arrivalAlpha.value=alpha;},sample(unit:number,c:Three.PerspectiveCamera){
    group.visible=ready;if(!ready)return;const portrait=c.aspect<1.10;group.scale.setScalar(unit*(portrait?.62:1));group.position.set((portrait?-67:-75)*unit,-44*unit,7*unit);
    if(portrait){
      c.updateWorldMatrix(true,false);group.updateMatrixWorld(true);let left=1;
      for(const x of [lo.x,hi.x])for(const y of [lo.y,hi.y])for(const z of [lo.z,hi.z])
        left=Math.min(left,tmp.set(x,y,z).applyMatrix4(group.matrixWorld).project(c).x);
      if(left<-.94){const center=tmp.copy(group.position).project(c).x,shift=tmp.copy(group.position);shift.x+=unit;
        const dx=shift.project(c).x-center;if(dx>.00001)group.position.x+=(-.94-left)*unit/dx;}
    }
  },hide(){group.visible=false;},dispose(){live=false;scene.remove(group);g.dispose();mat.dispose();picture.dispose();release(decoded);decoded=undefined;}};
}
