import type * as Three from 'three';
import url from './cardiac-atlas.glb?url&inline';

/** Project-authored reader for the small, known glTF subset in our checked artifact.
 * The module embeds this binary: setup is synchronous and never calls fetch(). */
export function decodeAtlas(T:typeof Three) {
  const txt=atob(url.slice(url.indexOf(',')+1)),buf=Uint8Array.from(txt,c=>c.charCodeAt(0));
  const h=new DataView(buf.buffer);
  if(h.getUint32(0,true)!==0x46546c67||h.getUint32(4,true)!==2||buf.length!==h.getUint32(8,true))throw Error('Invalid cardiac atlas GLB');
  const jl=h.getUint32(12,true),doc=JSON.parse(new TextDecoder().decode(buf.subarray(20,20+jl))),offset=28+jl;
  function attr(id:number) {
    const a=doc.accessors[id],v=doc.bufferViews[a.bufferView],n=a.type==='VEC3'?3:1;
    const opts=[buf.buffer,offset+(v.byteOffset??0)+(a.byteOffset??0),a.count*n] as const;
    return new T.BufferAttribute(a.componentType===5126?new Float32Array(...opts):new Uint16Array(...opts),n);
  }
  return doc.meshes.map((m:{name:string;extras:{layer:string};primitives:{attributes:{POSITION:number;_FAT:number};indices:number}[]})=>{
    const g=new T.BufferGeometry(),p=m.primitives[0];
    g.setAttribute('position',attr(p.attributes.POSITION));g.setAttribute('fatWeight',attr(p.attributes._FAT));g.setIndex(attr(p.indices));g.computeVertexNormals();
    return {name:m.name,layer:m.extras.layer,g};
  }) as {name:string;layer:string;g:Three.BufferGeometry}[];
}
