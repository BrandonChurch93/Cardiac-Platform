// Offline reader for the single private, size-only visit in Status 106.
// Usage: node kit/evidence/2026-12-03-2104-root-envelope.mjs <native packet directory>
// No product code, network, visitor recording, default change or general release checker.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
const dir=process.argv[2];assert(dir,'Supply the directory containing the eight native files and their SHA256SUMS.');
const raw=p=>readFileSync(resolve(dir,p)),str=p=>raw(p).toString('utf8'),json=p=>JSON.parse(str(p));
const stream=p=>str(p).trim().split('\n').map(s=>JSON.parse(s));
const hash=p=>createHash('sha256').update(raw(p)).digest('hex');
const add=(a,f)=>a.reduce((n,x)=>{const v=f(x);assert(Number.isSafeInteger(v)&&v>=0&&Number.isSafeInteger(n+v));return n+v},0);
const only=(a,tag)=>{assert.equal(a.length,1,tag);return a[0]};
assert.equal(hash('SHA256SUMS'),'165aeca961bffa8f733ea74de41632fda7d4715e990757ea2f72ce304024f3b4');
for(const row of str('SHA256SUMS').trim().split('\n')){const m=/^([a-f0-9]{64})  ([A-Za-z0-9_.-]+)$/.exec(row);assert(m);assert.equal(hash(m[2]),m[1]);}
const z=json('result.json'),d=z.document,ad=json('admission.json'),after=json('closure.json'),grant=json('release.json');
assert.equal(z.subject,'2c72b0e951bc6e79c3c9274ac654e6d35f2b19cd');assert.equal(z.dist,'6422a5a96269577727b887d99700b0de2517abbec6fe163adbed378c419a6d4b');
assert.equal(grant.subject,z.subject);assert.equal(grant.dist,z.dist);assert.equal(grant.actor,z.actor);assert(grant.noNetLog&&grant.noBody);
assert.equal(ad.subject,z.subject);assert.equal(ad.dist,z.dist);assert.equal(ad.files,87);
for(const k of ['boot','machine','tcpListeners','udpListeners'])assert.deepEqual(ad.host[k],after[k]);
assert.equal(after.ordinaryMutexPresent,false);assert.equal(after.rendererOrNode.length,0);
assert.deepEqual(d.viewport,[1280,800,1]);assert.equal(d.reduced,false);assert.equal(d.bare,true);assert.equal(d.site,'S-1');assert.equal(d.visible,'visible');
assert.equal(d.skipped,true);assert.deepEqual(z.issues,['actor-stop:AssertionError:ERR_ASSERTION']);assert.equal(z.observedTier,'unknown');
const nav=only(d.nav,'one navigation');assert.equal(nav.type,'navigate');assert.equal(nav.path,'/');assert.equal(nav.redirectCount,0);
const net=stream('network.ndjson'),http=stream('server.ndjson'),targets=stream('targets.ndjson'),rt=[nav,...d.resources];
const starts=http.filter(e=>e.kind==='server-start'),ends=http.filter(e=>e.kind==='server-finish'),sockets=z.serverOnly.sockets;
assert.equal(starts.length,22);assert.equal(ends.length,starts.length);assert.equal(rt.length,starts.length);assert.equal(new Set(starts.map(e=>e.path)).size,starts.length);
assert.equal(new Set(sockets.map(s=>s.id)).size,sockets.length);assert.equal(sockets.length,6);assert(sockets.every(s=>s.closed&&s.bytesWrittenAtClose>0));
for(const s of sockets){
 const requests=starts.filter(e=>e.socket===s.id);
 assert.deepEqual(requests.map(e=>e.path),s.requests);assert.deepEqual(requests.map(e=>e.n),requests.map((_,i)=>i+1));
 const observed=[];for(const e of requests){
  assert.equal(e.method,'GET');assert.equal(e.scope,'loopback');assert.equal(e.nonBare,false);
  const f=only(ends.filter(x=>x.socket===e.socket&&x.n===e.n),'one server finish');assert.equal(f.path,e.path);assert.equal(f.status,200);assert(f.seq>e.seq);
  const t=only(rt.filter(x=>x.path===e.path),'one timing entry');assert.equal(t.scope,'loopback');assert.equal(t.responseStatus,200);
  assert.equal(t.nonBare,false);assert(!t.deliveryType);observed.push(t);
 }assert(s.bytesWrittenAtClose>=add(observed,x=>x.encodedBodySize));
}
assert(starts.every(s=>sockets.some(x=>x.id===s.socket)));
const requests=net.filter(e=>e.kind==='requestWillBeSent');assert.equal(requests.length,starts.length);
assert(requests.every(q=>q.method==='GET'&&q.scope==='loopback'&&!q.nonBare&&!q.redirect));
assert(!net.some(q=>q.kind==='loadingFailed'||q.kind==='requestServedFromCache'||q.scope==='outside'));
assert(net.filter(e=>e.kind==='responseReceived').every(q=>q.status===200&&!q.disk&&!q.serviceWorker&&!q.prefetch));
const doc=only(requests.filter(e=>e.path==='/'&&e.type==='Document'&&e.session==='page'),'root request');assert.equal(doc.loaderId,z.navigation.loaderId);
const zero=doc.cdpSec-(doc.wallSec-d.origin/1000),worker=z.workerPath;
const attach=only(targets.filter(e=>e.kind==='attach'),'one dedicated worker');assert.equal(attach.path,worker);assert.equal(attach.waiting,false);
const facts=[];for(const t of rt){
 const start=only(requests.filter(e=>e.path===t.path),'one lookup by path');
 const matching=net.filter(e=>e.session===start.session&&e.requestId===start.requestId),f=matching.filter(e=>e.kind==='loadingFinished');
 const response=matching.filter(e=>e.kind==='responseReceived');
 if(t.path===worker){assert.equal(f.length,0);assert(t.responseEnd<t.startTime);continue}
 assert.equal(response.length,1);assert.equal(response[0].path,t.path);assert(t.responseEnd>=t.startTime);
 const fin=only(f,'joined finish');assert(fin.cdpSec>=start.cdpSec);facts.push({t,ms:(fin.cdpSec-zero)*1000,n:fin.encodedDataLength});
}
const upper=add(sockets,s=>s.bytesWrittenAtClose),limit=5000000;
const marks=[['paintEntry',d.paint.find(p=>p.name==='first-paint').ms],['fixed5000',5000],['timer5000',d.marks.five.ms],['siteHook',d.marks.hook.ms],['tail',d.ms]];
const bounds=marks.map(([id,at])=>{const ok=facts.filter(f=>f.ms<=at&&f.t.responseEnd<=at);return {id,ms:+at.toFixed(1),completeJoinedResponses:ok.length,encodedBodyLower:add(ok,f=>f.t.encodedBodySize),resourceTimingTransferLower:add(ok,f=>f.t.transferSize),cdpFinishedLower:add(ok,f=>f.n),exactBrowserTotal:null}});
for(const [i,key] of ['first-paint','fixed5000','observed5000','siteHook','quietTail'].entries()){
 const x=z.boundaries[key];assert.equal(x.exact,false);assert.equal(x.totals,null);assert.deepEqual([bounds[i].encodedBodyLower,bounds[i].resourceTimingTransferLower,bounds[i].cdpFinishedLower],Object.values(x.verifiedCompletedLowerBounds));
}
console.log(JSON.stringify({subject:z.subject,dist:z.dist,scope:'one private loopback no-input visit; not a tier, appearance or installation pass',
 viewport:d.viewport,observedTier:z.observedTier,normalMotion:!d.reduced,workerObservedUnpaused:!attach.waiting,unskippedOpeningProven:false,
 actorAccepted:false,reason:'Normal resolve and user interruption set the same marker; interval invalid for worker and no attributable browser finish.',
 status200:ends.length,gzip:ends.filter(e=>e.encoding==='gzip').length,noContentEncoding:ends.filter(e=>e.encoding===null).length,closedSockets:sockets.length,
 bounds,wholeVisitServerHttpUpper:upper,limitBytes:limit,marginFromUpper:limit-upper,exactBrowserTotal:null,
 externalTransferCoverage:'exclusive origin and single scoped browser; no outside resource observed',source:'native counters, internally cross-checked; not independently witnessed'},null,2));
