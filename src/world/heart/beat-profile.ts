import {beatSignals,deformPoint,beatGLSL} from './beat';

/** Select mechanics once for the life of a fixture. A pin and a material
 * must not choose independent motion, or the pin can detach from the skin. */
export interface BeatProfile {
  key:string;beatSignals:typeof beatSignals;deformPoint:typeof deformPoint;beatGLSL:string;
}
export const historicalBeat:BeatProfile=Object.freeze({key:'f05',beatSignals,deformPoint,beatGLSL});
