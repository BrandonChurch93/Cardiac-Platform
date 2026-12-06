import {createEveryBeatWave} from './every-beat-wave.mjs';
import {inspectWall} from '../engine/index.mjs';
import {placedCells,NO_PLACE_LETTER} from './tissue-cells';
const {everyBeatWave}=createEveryBeatWave(placedCells);

/** FI-4 is the pre-treatment finding, not the simulated result of a plan. RGB stores
 * the unrounded engine tick as a 24-bit integer. A=0 is invalid; 1 is living wall,
 * 2/3/4 the actual three channels. The shader never interpolates across those boundaries. */
export type WaveAnswer={caseId:string;width:number;height:number;tickMs:number;data:Uint8Array};
self.onmessage=({data:{caseId}}:MessageEvent<{caseId:string}>)=>{
  const f=everyBeatWave(caseId,[]),wall=inspectWall(caseId,[]),[width,height,layers]=f.dimensions;
  const plane=width*height,outer=plane*(layers-1),data=new Uint8Array(4*plane);
  for(let i=0;i<plane;i++){
    const ticks=f.ticks[outer+i];
    if(ticks<0||placedCells.rows[Math.floor(i/width)][i%width]===NO_PLACE_LETTER)continue;
    if(ticks>0xffffff)throw Error('Wave arrival outside lossless texture range');
    data.set([ticks&255,(ticks>>8)&255,(ticks>>16)&255,1+wall.channel[outer+i]],4*i);
  }
  const answer:WaveAnswer={caseId,width,height,tickMs:f.tickMs,data};
  self.postMessage(answer,{transfer:[data.buffer]});
};
