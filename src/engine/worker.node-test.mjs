import test from 'node:test';
import assert from 'node:assert/strict';
import {Worker as Thread} from 'node:worker_threads';
import {caseId,engine,fixturePaths} from './index.mjs';
import {runInWorker} from './client.mjs';

// Node's native worker_threads supplies a real independent thread, transfer
// lists and termination. Only the transport event names are adapted; worker,
// client, validation and graph code below test are the shipping files.
class ModuleWorker {
  constructor(url,{type}){
    assert.equal(type,'module');
    this.thread=new Thread(`
      const {parentPort,workerData}=require('node:worker_threads');
      globalThis.self={postMessage:(v,transfer)=>parentPort.postMessage(v,transfer)};
      import(workerData).then(()=>parentPort.on('message',data=>self.onmessage({data})));
    `,{eval:true,workerData:url.href});
    this.thread.on('message',data=>this.onmessage?.({data}));
    this.thread.on('error',e=>this.onerror?.(e));
  }
  postMessage(data){this.thread.postMessage(data);}
  terminate(){this.thread.terminate();}
}
globalThis.Worker=ModuleWorker;

test('real worker protocol, distinct progress messages, transferred map, identical deterministic result',async()=>{
  const paths=fixturePaths('v1'),progress=[],options={mapSiteId:2};
  const result=await runInWorker({caseId,paths,options,onProgress:p=>progress.push(p)});
  assert.deepEqual(result,engine(caseId,paths,options));
  assert.ok(result.map.ticks instanceof Int32Array);
  assert.equal(progress.length,result.tested.length);assert.equal(progress.at(-1).done,result.tested.length);
});
test('cancel after progress, cancel before launch and worker validation failures are terminal',async()=>{
  const c=new AbortController();let calls=0;
  await assert.rejects(runInWorker({caseId,signal:c.signal,onProgress:()=>{calls++;c.abort();}}),{name:'AbortError'});
  assert.equal(calls,1);
  await assert.rejects(runInWorker({caseId,signal:c.signal}),{name:'AbortError'});
  await assert.rejects(runInWorker({caseId:'unsupported'}),/built-in showcase case/);
});
