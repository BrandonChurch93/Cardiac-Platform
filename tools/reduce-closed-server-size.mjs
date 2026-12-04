import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,readdirSync,statSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {sha256,distInventory,SIZE_SCOPE,readClosedServerSize} from './closed-server-size.mjs';
const archiveSHA256='b91d3f90502286f1ce8a7120742fdb79487fb03208c4a21e95af4675b436894d';
const manifestSHA='165aeca961bffa8f733ea74de41632fda7d4715e990757ea2f72ce304024f3b4';
const subject='2c72b0e951bc6e79c3c9274ac654e6d35f2b19cd',expectedDist='6422a5a96269577727b887d99700b0de2517abbec6fe163adbed378c419a6d4b';
const one=(xs,what)=>{assert.equal(xs.length,1,what);return xs[0];},same=(a,b)=>assert.deepEqual(a,b);
const local=e=>{same(e.scope,'loopback');same(e.nonBare,false);};
const dict=(xs,k)=>{const m=new Map(xs.map(x=>[x[k],x]));same(m.size,xs.length);return m;};
export function reduceClosedServerSize(packet,distRoot){
  const dir=statSync(packet).isDirectory(),tar=(...args)=>execFileSync('tar',args,{maxBuffer:2e6});
  if(!dir)same(sha256(readFileSync(packet)),archiveSHA256);
  const read=n=>dir?readFileSync(join(packet,n)):tar('-xOzf',packet,'once/'+n);
  const sums=read('SHA256SUMS');same(sha256(sums),manifestSHA);
  const hashes={SHA256SUMS:manifestSHA},material={};
  for(const line of sums.toString().trimEnd().split('\n')){
    const m=/^([a-f0-9]{64})  ([\w.-]+)$/.exec(line);assert(m);assert(!Object.hasOwn(hashes,m[2]));const bytes=read(m[2]);same(sha256(bytes),m[1]);hashes[m[2]]=m[1];material[m[2]]=bytes.toString();
  }
  const actualNames=dir?readdirSync(packet):tar('-tzf',packet).toString().trimEnd().split('\n').filter(n=>n!=='once/').map(n=>{assert(n.startsWith('once/'));return n.slice(5);});
  same(actualNames.sort(),Object.keys(hashes).sort());
  const j=name=>JSON.parse(material[name+'.json']),nd=name=>material[name+'.ndjson'].trimEnd().split('\n').map(l=>JSON.parse(l));
  const a=j('admission'),z=j('closure'),release=j('release'),r=j('result'),s=nd('server'),net=nd('network'),targets=nd('targets'),doc=r.document;
  for(const header of [a,release,r]){same(header.subject,subject);same(header.dist,expectedDist);}
  same(release.authority,'one natural cold root size visit');same(release.actor,a.actorSHA);same(r.actor,a.actorSHA);
  for(const k of ['admit','counter','pipe','socket'])same(release[k],a[k+'SHA']);
  same(r.scope,'one private loopback signed-out natural motion root');same(doc.bare,true);same(doc.site,'S-1');same(doc.reduced,false);same(doc.tier,null);same(r.observedTier,'unknown');
  same(a.host.rendererOrNode.length,1);assert(a.host.rendererOrNode[0].cmd.includes('--lead-booked-once'));same(z.rendererOrNode,[]);
  for(const k of ['machine','boot','host','tcpListeners','udpListeners','ordinaryMutexPresent'])same(a.host[k],z[k]);
  same(z.ordinaryMutexPresent,false);same(z.udpListeners,[]);
  const arm=one(targets.filter(e=>e.kind==='armed'),'one cold client');assert(/^http:\/\/127\.0\.0\.1:[0-9]+$/.test(arm.root));same(doc.nav.length,1);
  const nav=doc.nav[0];same(nav.path,'/');same(nav.type,'navigate');same(nav.redirectCount,0);same(nav.entryType,'navigation');
  const worker=one(targets.filter(e=>e.kind==='attach'),'only child');local(worker);same(worker.type,'worker');same(worker.path,r.workerPath);
  same(one(targets.filter(e=>e.kind==='detach')).session,worker.session);
  const child=one(targets.filter(e=>e.kind==='child-network-enable-reply'));same(child.session,worker.session);same(child.ok,true);
  const {map,dist}=distInventory(distRoot);same(dist,expectedDist);same(map.size,a.files);
  const summary=r.serverOnly;same(summary.faults,[]);same(summary.allClosed,true);same(summary.dedicatedLedgerComplete,true);
  const starts=s.filter(e=>e.kind==='server-start'),fin=s.filter(e=>e.kind==='server-finish'),closes=s.filter(e=>e.kind==='socket-close');
  same(s.length,starts.length+fin.length+closes.length);same(starts.length,fin.length);
  same(starts[0].path,'/');const finish=dict(fin,'path');dict(starts,'path');
  const rt=dict([...doc.nav,...doc.resources],'path'),nw=net.filter(e=>e.kind==='requestWillBeSent'),rq=dict(nw,'path');dict(nw,'requestId');
  same([...rt.keys()].sort(),[...rq.keys()].sort());same([...rq.keys()].sort(),[...finish.keys()].sort());
  const ids=new Set(nw.map(e=>e.requestId)),seq=new Set();
  for(const e of [...s,...net,...targets]){assert(!seq.has(e.seq));seq.add(e.seq);}
  for(const e of net){assert(ids.has(e.requestId)&&['requestWillBeSent','responseReceived','dataReceived','loadingFinished'].includes(e.kind));if(e.session!=='page'){same(e.session,worker.session);same(e.requestId,worker.targetId);same(e.kind,'loadingFinished');}}
  const sockets=closes.map(e=>({id:e.socket,bytesWrittenAtClose:e.bytesWritten,requests:e.requests})).sort((a,b)=>a.id-b.id);
  same(sockets,summary.sockets.map(x=>{same(x.closed,true);return {id:x.id,bytesWrittenAtClose:x.bytesWrittenAtClose,requests:x.requests};}));
  const close=dict(closes,'socket'),allRootDocs=nw.filter(e=>e.type==='Document');same(one(allRootDocs).path,'/');
  const tail=r.boundaries.quietTail,tailRows=dict(tail.rows,'path');same([...tailRows.keys()].sort(),[...rt.keys()].sort());same(tail.unknown,[r.workerPath]);same(tail.exact,false);
  const rows=starts.map(e=>{
    const p=e.path,file=p==='/'?'index.html':p.slice(1),f=finish.get(p),t=rt.get(p),q=rq.get(p),content=map.get(file),tailRow=tailRows.get(p);
    for(const ev of [e,f,t,q])local(ev);assert(a.stockHTTPPaths.includes(p));same(e.method,'GET');same(q.method,'GET');same(q.redirect,false);same(q.frameId,r.navigation.frameId);
    same(f.socket,e.socket);same(f.n,e.n);assert(e.seq<f.seq&&f.seq<close.get(e.socket).seq);same(f.status,200);same(t.responseStatus,200);same(t.deliveryType,'');assert(t.transferSize>0);
    same(t.entryType,p==='/'?'navigation':'resource');same(t.contentEncoding||null,f.encoding);same(t.decodedBodySize,content.bytes);
    same(tailRow.body,t.encodedBodySize);same(tailRow.decoded,content.bytes);same(tailRow.status,200);same(tailRow.encoding||null,f.encoding);
    const events=net.filter(x=>x.requestId===q.requestId),resp=events.filter(x=>x.kind==='responseReceived'),data=events.filter(x=>x.kind==='dataReceived'),done=events.filter(x=>x.kind==='loadingFinished');
    let browserFinishBytes=null,coverage='worker RT size only; no matched browser finish';
    if(p===r.workerPath){
      same(q.requestId,worker.targetId);same(resp.length,0);same(data.length,0);assert(t.responseEnd<t.startTime);
      same(tailRow.wire,null);assert(tailRow.issues.includes('missing/conflicting received counter'));same(done.length,1);same(done[0].session,worker.session);assert(done[0].encodedDataLength<t.encodedBodySize);
    }else{
      same(q.loaderId,r.navigation.loaderId);const response=one(resp),end=one(done);local(response);same(response.path,p);same(response.status,200);same(response.encoding,f.encoding);
      for(const field of ['disk','prefetch','serviceWorker'])same(response[field],false);
      same(data.reduce((n,x)=>n+x.dataLength,0),content.bytes);assert(t.responseEnd>=t.startTime&&t.responseEnd>0);
      browserFinishBytes=end.encodedDataLength;same(tailRow.wire,browserFinishBytes);same(tailRow.issues,[]);coverage='page RT and CDP finished';
    }
    return {path:p,file,sha256:content.sha256,socket:e.socket,n:e.n,method:e.method,status:f.status,encoding:f.encoding||'identity',decodedBodyBytes:content.bytes,rtEncodedBodyBytes:t.encodedBodySize,browserFinishBytes,coverage};
  });
  const record={schema:'closed-server-size/v1',subject,dist,scope:SIZE_SCOPE,provenance:{archiveSHA256,memberSHA256:hashes},observations:{navigation:'single cold GET /',isolation:'dedicated HTTP/1 loopback server',tier:null,actorPass:false,exactBrowserBytes:null},summary:{requests:starts.length,finishes:fin.length,resourceTimingEntries:rt.size,closedSockets:closes.length,serverSummaryBytes:summary.responseSocketBytesWrittenOverWholeSession,rawEncodedBodySanityBytes:summary.receivedEncodedBodySanityCheck},rows,sockets};
  readClosedServerSize(record,distRoot,subject,expectedDist);return record;
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  const [packet,dist,out]=process.argv.slice(2);assert(packet&&dist&&out,'usage: node tools/reduce-closed-server-size.mjs original.tgz|original-directory selected-dist new-receipt.json');
  const bytes=JSON.stringify(reduceClosedServerSize(packet,dist),null,2)+'\n';writeFileSync(out,bytes,{flag:'wx'});console.log(sha256(bytes));
}
