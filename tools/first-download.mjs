// Replay what the browser received. Adding dist file sizes is not a network measurement.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,readdirSync} from 'node:fs';
import {dirname,resolve,sep} from 'node:path';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const positiveInt = n => Number.isSafeInteger(n) && n > 0;
const loopback = host => /^(localhost|127(?:\.\d+){3}|\[::1\])$/.test(host);

export function readVisit(file,distRoot,fingerprint,config) {
  const record=JSON.parse(readFileSync(file)),base=dirname(file);
  const companion=(suffix,digest)=>{
    assert.match(digest,/^[0-9a-f]{64}$/);
    const matches=readdirSync(base).filter(n=>n.endsWith(suffix))
      .map(n=>readFileSync(resolve(base,n))).filter(b=>sha(b)===digest);
    assert.equal(matches.length,1,`Missing or ambiguous original ${suffix} for ${file}`);
    return matches[0];
  };
  const raw=companion('.raw.json',record.rawSHA), wire=companion('.raw.json.wire.json',record.wireSHA);
  return measure(record,raw,wire,{distRoot,fingerprint,config});
}

export function measure(r,rawBytes,wireBytes,{distRoot,fingerprint,config}) {
  const raw=JSON.parse(rawBytes),wire=JSON.parse(wireBytes),limit=config.perf.firstPaintMb * 1_000_000;
  assert(positiveInt(limit),'Invalid config perf.firstPaintMb');
  assert.equal(sha(rawBytes),r.rawSHA); assert.equal(sha(wireBytes),r.wireSHA);
  assert.equal(wire.rawSha256,r.rawSHA); assert.equal(wire.scope,r.scope);
  assert.match(r.subject,/^[0-9a-f]{40}$/); assert.equal(raw.subject,r.subject); assert.equal(wire.subject,r.subject);
  assert.equal(r.dist,fingerprint,'Wrong served build'); assert.equal(wire.dist,fingerprint);
  assert.equal(raw.distTreeSha256 ?? raw.dist,fingerprint);
  const origin=new URL(wire.base).origin;
  assert.equal(origin,wire.base); assert(/^https?:$/.test(new URL(origin).protocol));
  assert(Array.isArray(wire.requests) && wire.requests.length);
  const first=wire.requests[0], served=new Map();
  assert.equal(first.type.toLowerCase(),'document','Document must be included');
  for(const [i,row] of wire.requests.entries()){
    const u=new URL(row.url); assert.equal(u.origin,origin); assert.equal(u.search+u.hash,'');
    assert.deepEqual([row.id,row.method,row.status],[i+1,'GET',200]);
    // URL-only matches are ambiguous if a response was requested twice.
    assert(!served.has(row.url),'Repeated URL needs a request-ID-resolved record');
    const rel=decodeURIComponent(u.pathname.slice(1))+(u.pathname.endsWith('/')?'index.html':'');
    const p=resolve(distRoot,rel); assert(p.startsWith(resolve(distRoot)+sep));
    const bytes=readFileSync(p); assert.equal(sha(bytes),row.sha256,`Served bytes changed: ${u.pathname}`);
    served.set(row.url,{...row,bytes:bytes.length});
  }
  const marks=[];
  for(const [label,c] of Object.entries(r.checks)){
    assert.deepEqual(c.faults,[]); assert.equal(c.mark.label,label);
    assert.equal(new URL(c.mark.href).origin,origin);
    assert(Number.isFinite(c.mark.atMs)&&Number.isFinite(c.mark.timeOrigin)&&c.mark.atMs>=c.mark.timeOrigin);
    const entries=new Map(c.mark.entries.map(e=>[e.url,e])),seen=new Set(),encodings={};
    assert.equal(entries.size,c.mark.entries.length); assert.equal(entries.size,c.initial.length);
    assert.equal(c.initial[0]?.url,first.url); assert.equal(c.initial[0]?.type?.toLowerCase(),'document');
    let bodies=0,transfer=0;
    for(const n of c.initial){
      const e=entries.get(n.url),s=served.get(n.url); assert(e&&s&&!seen.has(n.url)); seen.add(n.url);
      assert.equal(n.method,'GET'); assert.equal(n.status,200); assert.equal(n.cache,false); assert.equal(n.redirect,false);
      assert(Number.isFinite(n.startMs)&&Number.isFinite(n.endMs)&&n.startMs<=n.endMs&&n.endMs<=c.mark.atMs+1,
        'Unfinished response at checkpoint');
      assert(Number.isFinite(e.startTime)&&Number.isFinite(e.responseEnd)&&e.startTime>=0&&e.startTime<=e.responseEnd);
      assert(e.responseEnd<=c.mark.atMs-c.mark.timeOrigin+1);
      assert(positiveInt(e.encodedBodySize)&&positiveInt(n.encodedTransferBytes)&&n.encodedTransferBytes>=e.encodedBodySize);
      assert.equal(e.decodedBodySize,s.bytes); assert.equal(typeof n.encoding,'string');
      const encoding=n.encoding.toLowerCase(); assert(/^(identity|gzip|br|deflate|zstd)$/.test(encoding));
      if(encoding==='identity') assert.equal(e.encodedBodySize,s.bytes);
      encodings[encoding]=(encodings[encoding]??0)+1;
      bodies+=e.encodedBodySize; transfer+=n.encodedTransferBytes;
    }
    // A subsequently timed request is OK; an untimed omitted body makes this count unknowable.
    for(const [url,s] of served) if(!seen.has(url)) assert(Number.isFinite(s.startMs)&&s.startMs>c.mark.atMs,'Omitted or in-flight response');
    assert.equal(bodies,c.encodedBodyBytes); assert.equal(transfer,c.encodedTransferBytes);
    marks.push({label,encodings,bodies,transfer,bodyUnder:bodies<limit,transferUnder:transfer<limit});
  }
  assert(marks.length,'No ready boundary');
  const route=new URL(first.url).pathname;
  if(r.scope==='site') assert.equal(route,config.routes.site,'Not the site opening');
  return {scope:r.scope,route,origin,local:loopback(new URL(origin).hostname),limit,marks,
    subject:r.subject,rawSHA:r.rawSHA,siteTier:raw.siteTier??null};
}

// Plain Chrome DevTools Network events and browser Performance entries from the signed-out site.
// The PNG time is the compositor's timestamp, not FCP and not the time of a DOM mutation.
export function readSiteTrace(file,distRoot,fingerprint,config){
  const bytes=readFileSync(file),r=JSON.parse(bytes),d=r.document,nav=d.navigation;
  assert.equal(r.dist,fingerprint,'Wrong served build');assert.match(r.source,/^[a-f0-9]{40}$/);
  assert.deepEqual(r.issues,[]);assert.equal(nav.length,1);assert.equal(nav[0].type,'navigate');assert.equal(nav[0].redirectCount,0);
  const site=new URL(nav[0].name),origin=site.origin;
  assert.equal(site.pathname,config.routes.site);assert.equal(site.search+site.hash,'');
  assert.equal(d.href,site.href);assert.equal(r.hook.href,site.href);assert.equal(r.hook.timeOrigin,d.timeOrigin);
  assert(Number.isFinite(r.hook.ms)&&r.hook.ms>=config.viewer.site.hookSeconds*1000);
  const starts=new Map(),responses=new Map(),ends=new Map();
  for(const {name,p} of r.events){
    if(['loadingFailed','requestServedFromCache'].includes(name)) throw Error('Failed or cached request in ordinary site visit');
    let table;
    if(name==='requestWillBeSent'){assert.equal(p.request.method,'GET');assert(!p.redirectResponse);table=starts;}
    else if(name==='responseReceived') table=responses;
    else if(name==='loadingFinished') table=ends; else continue;
    assert(!table.has(p.requestId),'Duplicate or redirected request');table.set(p.requestId,p);
  }
  const navigation=[...starts.values()].filter(p=>p.type==='Document');assert.equal(navigation.length,1);
  assert.equal(starts.size,responses.size,'Unmatched response event');assert.equal(starts.size,ends.size,'Unmatched finish event');
  const n=navigation[0];assert.equal(n.request.url,site.href);assert.equal(r.navigation.loaderId,n.loaderId);
  const ms=t=>(t-n.timestamp)*1000+n.wallTime*1000-d.timeOrigin;
  const timings=new Map([...nav,...d.resources].map(t=>[t.name,t]));
  assert.equal(timings.size,nav.length+d.resources.length);assert.equal(timings.size,starts.size);
  const digests=new Map();
  for(const a of r.bodyDigests??[]){
    assert(!digests.has(a.requestId)&&starts.has(a.requestId),'Duplicate or unknown response-body digest');
    assert.equal(a.url,starts.get(a.requestId).request.url);digests.set(a.requestId,a);
  }
  const seen=new Set(),rows=[];
  for(const [id,p] of starts){
    const url=p.request.url,u=new URL(url),q=responses.get(id)?.response,end=ends.get(id),t=timings.get(url);
    assert(t&&q&&end&&!seen.has(url),'Incomplete or ambiguous network join');seen.add(url);
    assert.equal(q.url,url);assert.equal(u.origin,origin);assert.equal(u.search+u.hash,'');
    assert.equal(q.status,200);assert.equal(t.responseStatus,200);assert(!q.fromDiskCache&&!q.fromServiceWorker&&!q.fromPrefetchCache);
    const path=resolve(distRoot,decodeURIComponent(u.pathname.slice(1))+(u.pathname.endsWith('/')?'index.html':''));
    assert(path.startsWith(resolve(distRoot)+sep));const local=readFileSync(path);
    assert.equal(t.decodedBodySize,local.length);if(r.bodySha256?.[url])assert.equal(sha(local),r.bodySha256[url]);
    const bodyDigest=digests.get(id);
    if(bodyDigest){
      assert.equal(bodyDigest.status,200);assert.equal(bodyDigest.bytes,local.length);
      assert.equal(bodyDigest.sha256,sha(local),'Decoded response body differs from exact distribution');
      assert.equal(bodyDigest.localSha256,bodyDigest.sha256);assert.equal(bodyDigest.exact,true);
    }
    const head=Object.entries(q.headers).find(([k])=>k.toLowerCase()==='content-encoding');
    const encoding=(head?.[1]??'identity').toLowerCase();assert(/^(gzip|identity|br|deflate|zstd)$/.test(encoding));
    if(encoding==='identity')assert.equal(t.encodedBodySize,t.decodedBodySize);
    assert(positiveInt(t.encodedBodySize)&&positiveInt(end.encodedDataLength)&&end.encodedDataLength>=t.encodedBodySize);
    const start=ms(p.timestamp),finish=ms(end.timestamp);assert(Number.isFinite(start)&&Number.isFinite(finish)&&finish>=start);
    rows.push({url,encoding,start,finish,body:t.encodedBodySize,transfer:end.encodedDataLength,
      hashVerified:!!bodyDigest||typeof r.bodySha256?.[url]==='string'});
  }
  assert(r.frames.length);let previous=-Infinity;
  for(const f of r.frames){
    assert(/^\d+\.png$/.test(f.file));const png=readFileSync(resolve(dirname(file),f.file));
    assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert.equal(sha(png),f.sha256);
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],r.viewport);
    const when=f.metadata.timestamp*1000-d.timeOrigin;assert(Number.isFinite(when)&&when>=previous);previous=when;
  }
  const limit=config.perf.firstPaintMb*1e6;assert(positiveInt(limit));
  const mark=(label,at)=>{
    const started=rows.filter(x=>x.start<=at);
    if(started.some(x=>x.finish>at))return null; // No complete encoded-body count while a response is in flight.
    const bodies=started.reduce((a,x)=>a+x.body,0),transfer=started.reduce((a,x)=>a+x.transfer,0),encodings={};
    for(const x of started)encodings[x.encoding]=(encodings[x.encoding]??0)+1;
    return {label,at,encodings,bodies,transfer,bodyUnder:bodies<limit,transferUnder:transfer<limit};
  };
  // Capture is armed before the navigation. Keep and authenticate every PNG,
  // but a frame earlier than this document's time origin is not its first image.
  const firstSite=r.frames.find(f=>f.metadata.timestamp*1000>=d.timeOrigin);
  assert(firstSite,'No compositor frame at or after the site navigation');
  const firstMs=firstSite.metadata.timestamp*1000-d.timeOrigin,first=mark('first compositor sample at/after navigation (surface attribution not implied)',firstMs);
  const hook=mark('site opening observation',r.hook.ms);assert(hook,'Incomplete response at site observation');
  const bodyHashesComplete=rows.every(x=>x.hashVerified);
  const frameTransfers=r.frames.map(f=>{
    const at=f.metadata.timestamp*1000-d.timeOrigin,finished=rows.filter(x=>x.finish<=at);
    const inFlight=rows.filter(x=>x.start<=at&&x.finish>at);
    return {file:f.file,completed:finished.length,inFlight:inFlight.length,
      completedBodies:finished.reduce((a,x)=>a+x.body,0),completedTransfer:finished.reduce((a,x)=>a+x.transfer,0),
      exactAtFrame:inFlight.length===0};
  });
  return {scope:'site',route:site.pathname,origin,local:loopback(site.hostname),limit,subject:r.source,rawSHA:sha(bytes),
    marks:first?[first,hook]:[hook],firstFrameMs:firstMs,firstFrameBytesKnown:!!first,bodyHashesComplete,
    frameTransfers,siteTier:r.document.heart?.tier??null};
}

// This only clears the network-size line, never the first-image/motion/graphics checks.
// Four checkpoints from one probe page are not four independently cold site navigations.
export function networkHolds(visits,config,expectedOrigin){
  const holds=[];
  if(!visits.length) holds.push('No browser first-download records. Static file sizes do not prove a first download.');
  if(visits.some(v=>v.marks.some(m=>!m.bodyUnder||!m.transferUnder))) holds.push('A measured initial download is not strictly under the configured limit.');
  if(!expectedOrigin){holds.push('Published site first download UNKNOWN; no published origin supplied.');return holds;}
  const u=new URL(expectedOrigin);
  assert.equal(u.protocol,'https:'); assert.equal(u.origin,expectedOrigin); assert(!loopback(u.hostname));
  const siteVisits=visits.filter(v=>v.scope==='site'&&v.route===config.routes.site&&v.origin===u.origin&&!v.local&&v.bodyHashesComplete!==false&&v.firstFrameBytesKnown!==false);
  const byTier=new Map(),used=new Set();
  for(const v of siteVisits){
    if(!Object.hasOwn(config.perf.budgets,v.siteTier)||used.has(v.rawSHA))continue;
    used.add(v.rawSHA); if(v.marks.every(m=>m.bodyUnder&&m.transferUnder)) byTier.set(v.siteTier,true);
  }
  const absent=Object.keys(config.perf.budgets).filter(t=>!byTier.has(t));
  if(absent.length) holds.push('No passing cold site visit on the named published origin for: '+absent.join(', ')+'.');
  return holds;
}
