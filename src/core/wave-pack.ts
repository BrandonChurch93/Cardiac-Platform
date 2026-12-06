import {placedCells,NO_PLACE_LETTER,type Placed} from './tissue-cells';

/** RGB is an integer tick. Alpha 0: no light; 1..4: reachable living types;
 * 5: applied cut on the registered exterior (a material mark, never a wave). */
export const CUT_BYTE=5;
export type WaveAnswer={caseId:string;width:number;height:number;tickMs:number;data:Uint8Array};
export function packArrival(caseId:string,dimensions:readonly number[],tickMs:number,ticks:Int32Array,channels:Uint8Array,
  cut?:Uint8Array,places:Placed=placedCells):WaveAnswer{
  const [width,height,layers]=dimensions,n=width*height,outer=n*(layers-1);
  if(!(tickMs>0&&Number.isFinite(tickMs))||dimensions.length!==3||!dimensions.every(i=>Number.isSafeInteger(i)&&i>0)||
     ticks.length!==n*layers||channels.length!==ticks.length||(cut&&cut.length!==n)||
     places.dimensions[0]!==width||places.dimensions[1]!==height||places.rows.length!==height||places.rows.some(r=>r.length!==width))
    throw Error('Arrival field does not fit the registered wall');
  const data=new Uint8Array(4*n);
  for(let i=0;i<n;i++){
    if(places.rows[Math.floor(i/width)][i%width]===NO_PLACE_LETTER)continue;
    const t=ticks[outer+i];
    if(cut?.[i]){if(t!==-1)throw Error('An applied cut has an arrival');data[4*i+3]=CUT_BYTE;continue;}
    if(t===-1)continue;
    if(t<0||t>0xffffff||channels[outer+i]>3)throw Error('Invalid wave arrival or channel');
    data.set([t&255,(t>>8)&255,(t>>16)&255,1+channels[outer+i]],4*i);
  }
  return {caseId,width,height,tickMs,data};
}
