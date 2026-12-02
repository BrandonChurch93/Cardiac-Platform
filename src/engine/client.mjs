// Thin browser entry. No worker, timer, fetch or side effect until called.
// The UI owns each AbortController, including when a route unmounts.
export function runInWorker({caseId,paths=[],options={},signal,onProgress=()=>{}}) {
  return new Promise((resolve,reject)=>{
    const aborted=()=>new DOMException('Demo run cancelled','AbortError');
    if(signal?.aborted){reject(aborted());return;}
    const worker=new Worker(new URL('./worker.mjs',import.meta.url),{type:'module'});
    const requestId='case-run'; // Unique per worker, never shared across runs.
    let settled=false;
    const finish=(fn,value)=>{if(settled)return;settled=true;signal?.removeEventListener('abort',cancel);
      worker.terminate();fn(value);};
    const cancel=()=>finish(reject,aborted());
    signal?.addEventListener('abort',cancel,{once:true});
    worker.onmessage=({data})=>{
      if(settled||data.requestId!==requestId)return;
      if(data.type==='progress'){
        try{onProgress({done:data.done,total:data.total,siteId:data.siteId});}catch(e){finish(reject,e);}
      }else if(data.type==='result')finish(resolve,data.result);
      else if(data.type==='error')finish(reject,new Error(data.message));
    };
    worker.onerror=e=>finish(reject,new Error(e.message||'Demo worker failed'));
    worker.onmessageerror=()=>finish(reject,new Error('Demo worker reply could not be decoded'));
    try{worker.postMessage({type:'run',requestId,caseId,paths,options});}
    catch(e){finish(reject,e);}
  });
}
