import {geometryBytes} from '../world/heart/geometry-source';
import {unpackGeometry} from '../world/heart/unpack';
import {readSliceMeshes,section,type Mesh,type Slice} from './sliceMesh';
let meshes:Mesh[]|undefined;const cached=new Map<string,Slice>();
export function localSlice(index:number,count:number){
  if(!meshes)meshes=readSliceMeshes(unpackGeometry(geometryBytes()));
  const key=index+'/'+count;if(!cached.has(key)){if(cached.size>=12)cached.delete(cached.keys().next().value!);cached.set(key,section(meshes,index,count))}
  return cached.get(key)!;
}
