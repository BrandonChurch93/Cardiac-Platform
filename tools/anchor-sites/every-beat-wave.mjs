// Keep the field instrument directly importable by Node, without a TS loader or bundler.
import placed from '../../src/core/placed-cells.json' with {type:'json'};
import {createEveryBeatWave} from '../../src/core/every-beat-wave.mjs';
export {leastOf,lowEdge} from '../../src/core/every-beat-wave.mjs';
export const {starts,everyBeatWave}=createEveryBeatWave(placed);
