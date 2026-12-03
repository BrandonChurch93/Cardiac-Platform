// Offline, whole-visit ledger only. Not a hostcheck input or a replacement for
// readSiteTrace. Input pins must come from an independently retained receipt.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const hash=b=>createHash('sha256').update(b).digest('hex');
const int=n=>Number.isSafeInteger(n)&&n>0;
const one=(a,label)=>{assert.equal(a.length,1,label);return a[0];};
const keyed=(a,k)=>{
  const m=new Map();for(const x of a){assert(typeof x[k]==='string'&&x[k]&&!m.has(x[k]),'Duplicate or missing '+k);m.set(x[k],x);}return m;
};
const header=(row,name)=>Object.entries(row.headers).find(([k])=>k.toLowerCase()===name)?.[1];

export function partialWorkerAccounting(nativeBytes,traceBytes,{nativeSHA256,traceSHA256,workerPath}){
  assert.equal(hash(nativeBytes),nativeSHA256,'Original native byte pin mismatch');
  assert.equal(hash(traceBytes),traceSHA256,'Original trace byte pin mismatch');
  assert.match(workerPath,/^\/assets\/light-unpack\.worker-[a-zA-Z0-9_-]+\.js$/);
  const r=JSON.parse(nativeBytes),tr=JSON.parse(traceBytes).traceEvents,d=r.document;
  assert.match(r.source,/^[a-f0-9]{40}$/);assert.match(r.dist,/^[a-f0-9]{64}$/);assert.deepEqual(r.issues,[]);
  const nav=one(d.navigation,'Single navigation required'),root=new URL(d.href),workerURL=new URL(workerPath,root).href;
  assert(['127.0.0.1','localhost','[::1]'].includes(root.hostname)&&root.href===root.origin+'/','Private loopback root only');
  assert.equal(nav.name,root.href);assert.equal(nav.type,'navigate');assert.equal(nav.redirectCount,0);
  assert.equal(r.hook.href,root.href);assert.equal(r.hook.timeOrigin,d.timeOrigin);
  assert(!r.events.some(e=>['loadingFailed','requestServedFromCache'].includes(e.name)),'Failed/cached request');
  const events=n=>r.events.filter(e=>e.name===n).map(e=>e.p);
  const starts=keyed(events('requestWillBeSent'),'requestId'),responses=keyed(events('responseReceived'),'requestId'),
    ends=keyed(events('loadingFinished'),'requestId'),heads=keyed(events('responseReceivedExtraInfo'),'requestId'),
    sent=keyed(events('requestWillBeSentExtraInfo'),'requestId'),digests=keyed(r.bodyDigests,'requestId'),
    perf=keyed([nav,...d.resources],'name');
  const sameKeys=(a,b)=>a.size===b.size&&[...a.keys()].every(k=>b.has(k));
  assert(sameKeys(starts,heads)&&sameKeys(starts,sent),'Extra-info coverage mismatch');
  assert(sameKeys(responses,ends)&&sameKeys(responses,digests),'Page response, finish and received-digest IDs differ');
  assert([...responses.keys()].every(k=>starts.has(k)),'Unknown response');
  const omitted=one([...starts.keys()].filter(k=>!responses.has(k)),'Exactly one missing page-target response required');
  const w=starts.get(omitted);assert.equal(w.request.url,workerURL,'Unmatched request is not the expected worker');
  assert.equal(w.type,'Script');assert.equal(w.frameId,r.navigation.frameId);
  const doc=one([...starts.values()].filter(p=>p.type==='Document'),'Expected one document');
  assert.equal(doc.request.url,root.href);assert.equal(doc.loaderId,r.navigation.loaderId);
  assert.equal(header(sent.get(omitted),'sec-fetch-dest'),'worker','Not a dedicated worker request');
  assert.equal(header(sent.get(omitted),'sec-fetch-mode'),'same-origin');
  assert(!Object.hasOwn(r.bodySha256??{},workerURL),'A local or substitute digest cannot identify the received worker body');
  const urls=new Set();let pageBody=0,pageDecoded=0,pageTransfer=0,rtTransfer=0;
  for(const [id,p] of starts){
    const url=p.request.url,u=new URL(url),t=perf.get(url),extra=heads.get(id);
    assert(!p.redirectResponse&&!p.redirectHasExtraInfo&&p.request.method==='GET','Redirect or non-GET');
    assert.equal(u.origin,root.origin);assert.equal(u.search+u.hash,'');assert(!urls.has(url),'Duplicate request URL');urls.add(url);
    assert(t,'Missing browser timing');assert.equal(t.redirectStart,0);assert.equal(t.redirectEnd,0);
    assert.equal(t.responseStatus,200);assert.equal(extra.statusCode,200);
    assert(int(t.encodedBodySize)&&int(t.decodedBodySize)&&int(t.transferSize)&&t.transferSize>=t.encodedBodySize,'Invalid measured sizes');
    rtTransfer+=t.transferSize;
    if(id===omitted)continue;
    const q=responses.get(id).response,f=ends.get(id),h=digests.get(id);
    assert.equal(q.url,url);assert.equal(q.status,200);assert(!q.fromDiskCache&&!q.fromServiceWorker&&!q.fromPrefetchCache);
    assert(Number.isFinite(p.timestamp)&&Number.isFinite(f.timestamp)&&f.timestamp>=p.timestamp);
    assert(int(f.encodedDataLength)&&f.encodedDataLength>=t.encodedBodySize);
    assert.equal(h.url,url);assert.equal(h.status,200);assert.equal(h.bytes,t.decodedBodySize);
    assert.match(h.sha256,/^[a-f0-9]{64}$/);assert.equal(h.localSha256,h.sha256);assert.equal(h.exact,true);
    pageBody+=t.encodedBodySize;pageDecoded+=t.decodedBodySize;pageTransfer+=f.encodedDataLength;
  }
  assert.equal(perf.size,urls.size,'Unmatched browser timing');
  const t=perf.get(workerURL),extra=heads.get(omitted);
  assert.equal(t.entryType,'resource');assert.equal(t.initiatorType,'other');assert.equal(t.contentType,'text/javascript');
  assert.equal(t.contentEncoding,'gzip');assert.equal(header(extra,'content-encoding'),'gzip');
  assert([t.startTime,t.responseEnd,t.duration].every(Number.isFinite),'Missing worker timing fields');
  const event=(name,match)=>one(tr.filter(e=>e.name===name&&e.ph==='X'&&match(e.args)),'Missing or ambiguous '+name);
  const load=event('DedicatedWorkerHost::StartScriptLoad',a=>a.script_url===workerURL);
  const response=event('DedicatedWorkerHost::DidStartScriptLoad',a=>a.final_response_url===workerURL);
  const compile=event('v8.compileModule',a=>a.fileName===workerURL&&a.data?.url===workerURL);
  const run=event('FunctionCall',a=>a.data?.url===workerURL&&a.data?.functionName==='self.onmessage');
  assert(load.ts<=response.ts&&response.ts<=compile.ts&&compile.ts<=run.ts&&compile.pid===run.pid&&compile.tid===run.tid);
  assert.equal(String(run.args.data.scriptId),String(compile.args.data.scriptId));
  const rootEvent=name=>one(tr.filter(e=>e.name===name&&e.args?.frame===r.navigation.frameId&&
    e.args?.data?.navigationId===r.navigation.loaderId),'Missing or ambiguous root '+name);
  const navEvent=rootEvent('navigationStart'),paint=rootEvent('firstPaint');
  assert.equal(navEvent.args.data.documentLoaderURL,root.href);assert.equal(navEvent.args.data.isOutermostMainFrame,true);
  assert.equal(paint.pid,navEvent.pid);assert(navEvent.ts<=load.ts&&paint.ts>=navEvent.ts&&Number.isFinite(run.dur)&&run.dur>=0);
  return {scope:'partial-private-worker-ledger',origin:root.origin,local:true,subject:r.source,dist:r.dist,
    nativeSHA256,traceSHA256,marks:[],bodyHashesComplete:false,firstFrameBytesKnown:false,
    pageTarget:{count:responses.size,receivedDigestsRecorded:digests.size,encodedBodyBytes:pageBody,decodedBodyBytes:pageDecoded,cdpFinishedBytes:pageTransfer},
    worker:{url:workerURL,status:200,encoding:'gzip',encodedBodyBytes:t.encodedBodySize,decodedBodyBytes:t.decodedBodySize,
      resourceTimingTransferSize:t.transferSize,receivedBodySHA256:null,cdpFinishedBytes:null,startMs:null,finishMs:null,
      reportedResourceTiming:{startTime:t.startTime,responseEnd:t.responseEnd,duration:t.duration},compiledAndRan:true,
      callbackEndedBeforeRootFirstPaint:run.ts+run.dur<paint.ts},
    wholeVisit:{count:starts.size,encodedBodyBytes:pageBody+t.encodedBodySize,decodedBodyBytes:pageDecoded+t.decodedBodySize,
      resourceTimingTransferSize:rtTransfer,cdpFinishedBytes:null},
    limitations:'Whole-visit browser body counts only. Raw worker timing is not an interval. No per-frame total, full CDP transfer, fresh distribution verification, installation or published-tier result.'};
}

if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  const args=process.argv.slice(2);assert.equal(args.length,5,'NATIVE.json TRACE.json TRUSTED_NATIVE_SHA256 TRUSTED_TRACE_SHA256 EXPECTED_WORKER_PATH');
  const [native,trace,nativeSHA256,traceSHA256,workerPath]=args;
  console.log(JSON.stringify(partialWorkerAccounting(readFileSync(native),readFileSync(trace),{nativeSHA256,traceSHA256,workerPath}),null,2));
}
