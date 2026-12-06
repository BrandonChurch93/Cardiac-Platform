import {createEveryBeatWave} from './every-beat-wave.mjs';
import {inspectWall} from '../engine/index.mjs';
import {placedCells} from './tissue-cells';
import {packArrival} from './wave-pack';
const {everyBeatWave}=createEveryBeatWave(placedCells);

/** FI-4 is the pre-treatment finding, not the simulated result of a plan. RGB stores
 * the unrounded engine tick as a 24-bit integer. A=0 is invalid; 1 is living wall,
 * 2/3/4 the actual three channels. The shader never interpolates across those boundaries. */
self.onmessage=({data:{caseId}}:MessageEvent<{caseId:string}>)=>{
  const f=everyBeatWave(caseId,[]),wall=inspectWall(caseId,[]);
  const answer=packArrival(caseId,f.dimensions,f.tickMs,f.ticks,wall.channel);
  self.postMessage(answer,{transfer:[answer.data.buffer]});
};
