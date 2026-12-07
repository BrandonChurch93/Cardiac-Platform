import type * as Three from 'three';
import {readStaticBody} from '../../world/heart/static-body.mjs';
import url from '../opening-artery.bin?url';

async function load(){
  const body=await readStaticBody(url,201607);
  return new Response(new Blob([body]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}

// An invented branching cast, set in room coordinates. Its vertices never
// receive the organ's beating displacement. No emissive term or new lights.
export function createArtery(T:typeof Three,scene:Three.Scene,read=load,onReady=()=>{}){
  const stand=new T.Group();stand.name='S-1 branching cast';stand.visible=false;scene.add(stand);
  stand.userData.loadState='loading';
  const surface=new T.MeshPhysicalMaterial({color:0xffffff,roughness:.31,metalness:0,
    clearcoat:.56,clearcoatRoughness:.19,vertexColors:true});
  let live=true,geometry:Three.BufferGeometry|undefined;
  void read().then(bytes=>{
    if(!live)return;const d=new DataView(bytes),n=d.getUint32(0,true),k=d.getUint32(4,true);
    if(n<3||n>65535||k%3||k<3||k>=90000||bytes.byteLength!==8+8*n+2*k)throw Error('Invalid opening cast geometry');
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(Float32Array.from(new Int16Array(bytes,8,n*3),q=>q/256),3));
    g.setIndex(new T.BufferAttribute(new Uint16Array(bytes,8+6*n,k),1));g.computeVertexNormals();g.computeBoundingBox();geometry=g;
    const caliber=new Uint8Array(bytes,8+6*n+2*k,n),band=new Uint8Array(bytes,8+7*n+2*k,n);
    const colors=new Float32Array(3*n),p=g.getAttribute('position');
    const fine=new T.Color(0xac3934),wall=new T.Color(0xda8172),pale=new T.Color(0xf1c6a9),col=new T.Color();
    for(let i=0;i<n;i++){
      const bulk=T.MathUtils.smoothstep(caliber[i]/255,.09,.83);
      const phase=2*Math.PI*band[i]/255+.36*Math.sin(p.getX(i)*.45+p.getZ(i)*.64);
      const cuff=T.MathUtils.smoothstep(Math.cos(phase),.22,.93);
      col.lerpColors(fine,wall,bulk).lerp(pale,(.075+.49*cuff)*bulk).toArray(colors,i*3);
    }
    g.setAttribute('color',new T.BufferAttribute(colors,3));
    const mesh=new T.Mesh(g,surface);mesh.name='Seeded opening cast';stand.add(mesh);stand.userData.loadState='ready';onReady();
  }).catch((e:unknown)=>{
    if(!live)return;stand.userData.loadState='error';console.error('S-1 branching cast unavailable:',e);
  });
  return {get visible(){return stand.visible;},appear(alpha:number){
    surface.opacity=alpha;surface.transparent=alpha<1;
  },sample(unit:number,c:Three.PerspectiveCamera){
    if(!geometry)return;const phone=c.aspect<1.10;
    stand.visible=true;stand.scale.setScalar(unit*(phone?.305:.562));
    stand.position.set((phone?50:65.48)*unit,(phone?-37.3:-26.34)*unit,10*unit);
  },hide(){stand.visible=false;},dispose(){live=false;scene.remove(stand);geometry?.dispose();surface.dispose();}};
}
