import {beatSignals,deformPoint,beatGLSL} from './visitor-beat';
import type {BeatProfile} from './beat-profile';

export const visitorBeat:BeatProfile=Object.freeze({key:'visitor',beatSignals,deformPoint,beatGLSL});
