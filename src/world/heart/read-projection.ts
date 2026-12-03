import type * as Three from 'three';
import {unpackGeometry} from './unpack';
import {readAtlas} from './read-atlas';
export function readProjection(T:typeof Three,packed:Uint8Array){
  return readAtlas(T,unpackGeometry(packed));
}
