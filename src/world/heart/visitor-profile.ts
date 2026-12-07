import {beatSignals,deformPoint,beatGLSL} from './visitor-beat';
import type {BeatProfile} from './beat-profile';

// At reference strength v<=1, kick<=1, fill<=.65, so load<=.96+.43.
// The atrial term cannot lower a vertex by more than 3.1 mm and is zero
// below -39 mm. Either 8-mm fat pad vanishes below -19.34 mm. Use the
// sum of BOTH pads' worst settling (-2*1.10*.65) where either can exist.
// Ring travel uses its largest wall value; the upper taper can only reduce it.
export function visitorFloorLowerY(y:number,travel:number){
  return y-Math.max(0,Math.min(1,(y+58)/77))*travel*(.96+.43)
    -(y> -39?3.1:0)-(y> -19.34?2*1.10*.65:0);
}
export const visitorBeat:BeatProfile=Object.freeze({key:'visitor',beatSignals,deformPoint,beatGLSL,floorLowerY:visitorFloorLowerY});
