import {engine} from './index.mjs';

// Use a dedicated module worker per run. Termination cancels computation even
// while the worker is in a synchronous graph traversal.
self.onmessage=({data})=>{
  const requestId=data?.requestId;
  try {
    if(data?.type!=='run'||typeof requestId!=='string')throw new TypeError('Invalid run request');
    const result=engine(data.caseId,data.paths,data.options,
      progress=>self.postMessage({type:'progress',requestId,...progress}));
    self.postMessage({type:'result',requestId,result},result.map ? [result.map.ticks.buffer] : []);
  }catch(e){self.postMessage({type:'error',requestId,message:e.message});}
};
