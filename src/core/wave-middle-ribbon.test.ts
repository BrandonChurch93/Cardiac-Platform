import {expect,it,vi} from 'vitest';
import * as T from 'three';
import {caseId} from '../engine/index.mjs';
import {caseMap} from './tissue-wall';
import {opticalStudy} from './wave-optical-study';
import type {WaveAnswer} from './wave-arrival.worker';

it('softens the straight first return without delaying its turn or erasing its shoulder',async()=>{
  let answer!:WaveAnswer;
  const worker={postMessage:(v:WaveAnswer)=>{answer=v;},onmessage:null as null|((e:{data:{caseId:string}})=>void)};
  vi.stubGlobal('self',worker);
  try{await import('./wave-arrival.worker');worker.onmessage!({data:{caseId}});}finally{vi.unstubAllGlobals();}
  const {data,width,height,tickMs}=answer,st=opticalStudy(T,data,width,height,tickMs,caseMap(caseId)!.data);
  const image=st.map.image,bytes=image.data as Uint8Array;
  const chartCentre=(x:number,y:number)=>2*(3*x+1+image.width*(3*y+1));
  try{
    const bend=[[30,35],[30,37],[31,38],[33,38]];
    const first=bend.map(()=>-1);
    for(let ms=0;ms<=150;ms+=5){
      st.draw(ms);bend.forEach(([x,y],j)=>{if(first[j]<0&&bytes[chartCentre(x,y)])first[j]=ms;});
    }
    expect(first).toEqual([80,100,125,145]); // The head still advances around the bend.
    st.draw(266);
    // At these two chart centres the old [core,shoulder] bytes were [62,5]
    // and [99,1]. Lower the core, retain its presence and the existing shoulder.
    for(const [x,old,shoulder] of [[46,62,5],[53,99,1]]){
      const i=chartCentre(x,38);expect(bytes[i]).toBeGreaterThan(.40*old);
      expect(bytes[i]).toBeLessThan(.52*old);expect(bytes[i+1]).toBe(shoulder);
    }
  }finally{st.dispose();}
});
