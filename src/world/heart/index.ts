import {makeAtlasWith} from './atlas-scene';
import {decodeAtlas} from './decode';
import {bakedFields} from './maps';
export {atlasLight} from './atlas-scene';
type Args=Parameters<typeof makeAtlasWith>;
export function makeAtlasHeart(T:Args[0],scene:Args[1],cfg:Args[2],options:Args[3]={}){
  return makeAtlasWith(T,scene,cfg,options,bakedFields(T),decodeAtlas(T));
}
