import type * as Three from 'three';
import {geometryBytes} from './geometry-source';
import {unpackGeometry} from './unpack';
import {readAtlas} from './read-atlas';

/** Project-authored reader for the small, known glTF subset in our checked artifact.
 * The complete packed source is available before construction; no draw-time I/O. */
export function decodeAtlas(T:typeof Three) {
  return readAtlas(T,unpackGeometry(geometryBytes()));
}
