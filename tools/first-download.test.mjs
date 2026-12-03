const {test}=process.env.VITEST_WORKER_ID?await import('vitest'):await import('node:test');
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {measure,networkHolds,readSiteTrace} from './first-download.mjs';
import {staticFingerprint} from './static-fingerprint.mjs';

const hash=b=>createHash('sha256').update(b).digest('hex');
function fixture(t,origin='http://127.0.0.1:8888'){
  const dir=mkdtempSync(join(tmpdir(),'cardiac-size-test-'));
  (t.after??t.onTestFinished).call(t,()=>rmSync(dir,{recursive:true,force:true}));
  const bytes=Buffer.from('compressed body fixture document');writeFileSync(join(dir,'index.html'),bytes);
  const url=origin+'/',subject='a'.repeat(40),dist=staticFingerprint(dir),config={routes:{site:'/'},perf:{firstPaintMb:0.000020,budgets:{low:{},balanced:{},high:{},ultra:{}}}};
  const raw={subject,dist,siteTier:'balanced'},rawBuf=Buffer.from(JSON.stringify(raw)),rawSHA=hash(rawBuf);
  const side={scope:'site',subject,dist,rawSha256:rawSHA,base:origin,requests:[{id:1,url,method:'GET',status:200,type:'document',sha256:hash(bytes)}]};
  const sBuf=Buffer.from(JSON.stringify(side)), wireSHA=hash(sBuf);
  const check={mark:{label:'ready',href:url,timeOrigin:1000,atMs:1050,entries:[{url,startTime:0,responseEnd:40,encodedBodySize:12,decodedBodySize:bytes.length}]},
    initial:[{url,method:'GET',status:200,type:'Document',startMs:1000,endMs:1040,encoding:'gzip',cache:false,redirect:false,encodedTransferBytes:19}],
    encodedBodyBytes:12,encodedTransferBytes:19,faults:[]};
  const record={scope:'site',subject,dist,rawSHA,wireSHA,checks:{ready:check}};
  return {record,side,rawBuf,sBuf,check,config,dir,run:()=>measure(record,rawBuf,sBuf,{distRoot:dir,fingerprint:dist,config})};
}
test('uses actual encoded bodies, records HTTP overhead and encoding separately',t=>{
  const f=fixture(t),m=f.run().marks[0];assert.deepEqual([m.bodies,m.transfer,m.encodings],[12,19,{gzip:1}]);
  assert(m.bodyUnder&&m.transferUnder);
});
test('the configured threshold is decimal and strictly less, not less than or equal',t=>{
  const f=fixture(t);f.config.perf.firstPaintMb=0.000012;const m=f.run().marks[0];assert(!m.bodyUnder&&!m.transferUnder);
  f.config.perf.firstPaintMb=0.000019;assert(!f.run().marks[0].transferUnder);
});
test('rejects a cached or unfinished visit and altered body sum',t=>{
  const f=fixture(t),n=f.check.initial[0];n.cache=true;assert.throws(f.run);n.cache=false;
  n.endMs=1052;assert.throws(f.run);n.endMs=1040;f.check.encodedBodyBytes=2;assert.throws(f.run);
});
test('rejects omission of the document and a decoded body from a different build',t=>{
  const f=fixture(t);f.check.initial[0].type='Script';assert.throws(f.run);
  f.check.initial[0].type='Document';writeFileSync(join(f.dir,'index.html'),'different');assert.throws(f.run);
});
test('a replaced raw/wire original or an untimed omitted response is not evidence',t=>{
  const f=fixture(t);f.record.rawSHA='0'.repeat(64);assert.throws(f.run);
  f.record.rawSHA=hash(f.rawBuf);const url='http://127.0.0.1:8888/x.js',body='late';
  writeFileSync(join(f.dir,'x.js'),body);f.side.requests.push({id:2,url,method:'GET',status:200,type:'script',sha256:hash(body)});
  const wire=Buffer.from(JSON.stringify(f.side));f.record.wireSHA=hash(wire);
  assert.throws(()=>measure(f.record,f.rawBuf,wire,{distRoot:f.dir,fingerprint:f.record.dist,config:f.config}),/Omitted or in-flight/);
});
test('the site and its published host are not interchangeable with local or app URLs',t=>{
  const local=fixture(t),v=local.run(),expected='https://published.example';
  assert(networkHolds([v],local.config,expected).some(s=>s.includes('low, balanced, high, ultra')));
  const pub=fixture(t,expected),p=pub.run();
  assert(networkHolds([p,p,p,p],pub.config,expected).some(s=>s.includes('low, high, ultra')));
  assert(networkHolds([],pub.config).length);
  const distinct=['low','balanced','high','ultra'].map((tier,i)=>({...p,siteTier:tier,rawSHA:String(i).repeat(64)}));
  assert.deepEqual(networkHolds(distinct,pub.config,expected),[]);
  assert(networkHolds(distinct.map(v=>({...v,firstFrameBytesKnown:false})),pub.config,expected).length);
  assert(networkHolds(distinct.map(v=>({...v,scope:'probe'})),pub.config,expected).length);
});

test('site compositor intake separates the first photographed frame from a later network boundary',t=>{
  const f=fixture(t),url='http://127.0.0.1:8888/',rel='0000.png';
  const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=','base64');
  writeFileSync(join(f.dir,rel),png);
  const entry=f.check.mark.entries[0],nav={name:url,type:'navigate',redirectCount:0,responseStatus:200,...entry};
  const ctx={...f.config,viewer:{site:{hookSeconds:5}}},dist=f.record.dist;
  const events=[
    {name:'requestWillBeSent',p:{requestId:'1',request:{method:'GET',url},type:'Document',loaderId:'L',timestamp:2,wallTime:1}},
    {name:'responseReceived',p:{requestId:'1',response:{url,status:200,headers:{'Content-Encoding':'gzip'}}}},
    {name:'loadingFinished',p:{requestId:'1',timestamp:2.04,encodedDataLength:19}}
  ];
  const r={source:f.record.subject,dist,viewport:[1,1],issues:[],document:{href:url,timeOrigin:1000,navigation:[nav],resources:[],heart:{tier:'balanced'}},
    navigation:{loaderId:'L'},hook:{href:url,ms:5100,timeOrigin:1000},events,frames:[{file:rel,metadata:{timestamp:1.02},sha256:hash(png)}]};
  const file=join(f.dir,'native.json'),run=()=>{writeFileSync(file,JSON.stringify(r));return readSiteTrace(file,f.dir,dist,ctx);};
  let v=run();assert.equal(v.firstFrameBytesKnown,false);assert.equal(v.bodyHashesComplete,false);
  assert.deepEqual(v.frameTransfers,[{file:rel,completed:0,inFlight:1,completedBodies:0,completedTransfer:0,exactAtFrame:false}]);
  assert.deepEqual(v.marks.map(m=>[m.label,m.bodies,m.transfer]),[['site opening observation',12,19]]);
  r.frames[0].metadata.timestamp=1.05;r.bodySha256={[url]:f.side.requests[0].sha256};
  v=run();assert(v.firstFrameBytesKnown&&v.bodyHashesComplete);assert.deepEqual(v.marks[0].encodings,{gzip:1});
  assert.deepEqual(v.frameTransfers,[{file:rel,completed:1,inFlight:0,completedBodies:12,completedTransfer:19,exactAtFrame:true}]);
  writeFileSync(join(f.dir,'9999.png'),png);
  r.frames.unshift({file:'9999.png',metadata:{timestamp:0.994},sha256:hash(png)});
  v=run();assert.equal(v.firstFrameMs,50);assert.equal(v.marks[0].bodies,12);assert.equal(v.frameTransfers.length,2);
  r.frames[0].sha256='0'.repeat(64);assert.throws(run);r.frames[0].sha256=hash(png);
  const positive=r.frames.pop();assert.throws(run,/No compositor frame/);r.frames.push(positive);r.frames.shift();
  const digest=r.bodySha256[url];delete r.bodySha256;r.bodyDigests=[{requestId:'1',url,status:200,bytes:entry.decodedBodySize,sha256:digest,localSha256:digest,exact:true}];
  assert(run().bodyHashesComplete);r.bodyDigests[0].sha256='a'.repeat(64);assert.throws(run,/response body differs/);
  r.bodyDigests[0].sha256=digest;r.bodyDigests.push(r.bodyDigests[0]);assert.throws(run,/Duplicate/);r.bodyDigests.pop();
  events.push({name:'loadingFinished',p:{requestId:'extra',timestamp:2.06,encodedDataLength:9}});
  assert.throws(run,/Unmatched finish/);events.pop();
  events[1].p.response.fromDiskCache=true;assert.throws(run);delete events[1].p.response.fromDiskCache;
  r.frames[0].sha256='0'.repeat(64);assert.throws(run);
});
