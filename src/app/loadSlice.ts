import packed from '../world/heart/geometry.field?url&inline';
import {unpackGeometry} from '../world/heart/unpack';
import {readSliceMeshes,section,type Mesh,type Slice} from './sliceMesh';
let meshes:Mesh[]|undefined;const cached=new Map<string,Slice>();
export function localSlice(index:number,count:number){
  if(!meshes){const end=packed.indexOf(',');if(!packed.startsWith('data:')||end<0)throw Error('Local geometry not embedded');
    meshes=readSliceMeshes(unpackGeometry(Uint8Array.from(atob(packed.slice(end+1)),c=>c.charCodeAt(0))));}
  const key=index+'/'+count;if(!cached.has(key)){if(cached.size>=12)cached.delete(cached.keys().next().value!);cached.set(key,section(meshes,index,count))}
  return cached.get(key)!;
}
