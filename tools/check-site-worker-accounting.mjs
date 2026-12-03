// Opt-in offline regression against privately supplied originals. Never writes them.
// Same arguments as site-worker-accounting.mjs. A modified test record is not a visit.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {partialWorkerAccounting as account} from './site-worker-accounting.mjs';
import {networkHolds,readSiteTrace} from './first-download.mjs';

const [native,trace,nativeSHA256,traceSHA256,workerPath]=process.argv.slice(2);
assert(workerPath,'NATIVE TRACE TRUSTED_NATIVE_SHA256 TRUSTED_TRACE_SHA256 EXPECTED_WORKER_PATH');
const nb=readFileSync(native),tb=readFileSync(trace),opts={nativeSHA256,traceSHA256,workerPath};
const sha=x=>createHash('sha256').update(x).digest('hex'),pack=x=>Buffer.from(JSON.stringify(x));
const out=account(nb,tb,opts),url=out.worker.url,cfg=JSON.parse(readFileSync(new URL('../config/showcase.json',import.meta.url)));
assert.equal(out.pageTarget.count+1,out.wholeVisit.count);
assert.equal(out.pageTarget.encodedBodyBytes+out.worker.encodedBodyBytes,out.wholeVisit.encodedBodyBytes);
assert.equal(out.worker.receivedBodySHA256,null);assert.equal(out.worker.cdpFinishedBytes,null);assert.equal(out.wholeVisit.cdpFinishedBytes,null);
assert.equal(out.worker.startMs,null);assert.equal(out.worker.finishMs,null);assert.deepEqual(out.marks,[]);
assert.equal(out.bodyHashesComplete,false);assert.equal(out.firstFrameBytesKnown,false);
// Even hypothetical relabelling of its origin/tier cannot make these incomplete joins a pass.
const fake='https://published.example';
const cases=Object.keys(cfg.perf.budgets).map((siteTier,i)=>({...out,scope:'site',route:'/',local:false,origin:fake,siteTier,rawSHA:String(i).repeat(64)}));
assert(networkHolds(cases,cfg,fake).some(x=>x.includes('No passing cold site visit')));
console.log('PASS partial totals only; missing body/transfer/clocks and published tiers remain unknown');
// The strict guard fires before accessing dist. This does not claim a fresh dist comparison.
assert.throws(()=>readSiteTrace(native,'/unused-before-response-guard',out.dist,cfg),e=>e.code==='ERR_ASSERTION'&&
  e.message.includes('Unmatched response event')&&e.actual===out.wholeVisit.count&&e.expected===out.pageTarget.count);
console.log('PASS independent preservation of strict reader failure:',out.wholeVisit.count,'starts vs',out.pageTarget.count,'responses');
const get=(r,n)=>r.events.find(e=>e.name===n&&e.p.request?.url===url)?.p;
const timing=r=>r.document.resources.find(t=>t.name===url);
function reject(label,fn,expected,{repin=true}={}){
  const r=JSON.parse(nb),t=JSON.parse(tb);fn(r,t);
  const b=pack(r),v=pack(t);
  // For structural controls only, deliberately re-pin the in-memory mutation
  // so rejection has to come from the join checks, not just file provenance.
  const pin=repin?{...opts,nativeSHA256:sha(b),traceSHA256:sha(v)}:{...opts,traceSHA256:sha(v)};
  assert.throws(()=>account(b,v,pin),expected,label);console.log('PASS rejects',label);
}
reject('wrong unmatched URL',r=>{get(r,'requestWillBeSent').request.url+='?other=1';},/not the expected worker/);
reject('extra non-worker GET, even with both extra-info records',r=>{
  const id=get(r,'requestWillBeSent').requestId;
  for(const name of ['requestWillBeSent','requestWillBeSentExtraInfo','responseReceivedExtraInfo']){
    const e=structuredClone(r.events.find(e=>e.name===name&&e.p.requestId===id));e.p.requestId+='-extra';
    if(name==='requestWillBeSent')e.p.request.url=new URL('other.js',url).href;r.events.push(e);
  }
},/Exactly one missing/);
reject('redirect',r=>{get(r,'requestWillBeSent').redirectResponse={status:302};},/Redirect/);
reject('local SHA substituted as worker body hash',r=>{r.bodySha256={[url]:r.bodyDigests[0].localSha256};},/substitute digest/);
reject('page digest assigned to the worker request ID',r=>{r.bodyDigests[0].requestId=get(r,'requestWillBeSent').requestId;},/digest IDs differ/);
// The worker is chunked: there is no independent canonical encoded length in
// its headers. A plausible +1-byte tamper is caught by the *trusted original* pin.
reject('plausible fabricated body size in a different original',r=>{timing(r).encodedBodySize++;},/native byte pin mismatch/,{repin:false});
reject('impossible repinned encoded/transfer size',r=>{timing(r).encodedBodySize=timing(r).transferSize+1;},/Invalid measured sizes/);
reject('missing worker Resource Timing row',r=>{r.document.resources=r.document.resources.filter(t=>t.name!==url);},/Missing browser timing/);
reject('missing worker clock',r=>{delete timing(r).duration;},/Missing worker timing fields/);
reject('non-worker fetch destination',r=>{
  const id=get(r,'requestWillBeSent').requestId,h=r.events.find(e=>e.name==='requestWillBeSentExtraInfo'&&e.p.requestId===id).p.headers;
  h[Object.keys(h).find(k=>k.toLowerCase()==='sec-fetch-dest')]='script';
},/Not a dedicated worker/);
reject('compile for a different URL',(_,t)=>{
  t.traceEvents.find(e=>e.name==='v8.compileModule'&&e.args.fileName===url).args.fileName+='?other';
},/Missing or ambiguous v8.compileModule/);
reject('missing worker execution',(_,t)=>{
  t.traceEvents=t.traceEvents.filter(e=>!(e.name==='FunctionCall'&&e.args.data?.url===url&&e.args.data?.functionName==='self.onmessage'));
},/Missing or ambiguous FunctionCall/);
