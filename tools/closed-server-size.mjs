import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,readdirSync,lstatSync} from 'node:fs';
import {join,resolve,relative} from 'node:path';

export const sha256=b=>createHash('sha256').update(b).digest('hex');
export const SIZE_SCOPE='one cold signed-out bare local root; whole sitting';
const hex=(s,n)=>typeof s==='string'&&s.length===n&&/^[0-9a-f]+$/.test(s);
const pos=n=>Number.isSafeInteger(n)&&n>0;
const keys=(o,...ks)=>assert.deepEqual(Object.keys(o).sort(),ks.sort(),'unexpected/missing record keys');
export function distInventory(dir){
  const root=resolve(dir),walk=d=>readdirSync(d,{withFileTypes:true}).flatMap(e=>{
    const p=join(d,e.name);if(e.isDirectory())return walk(p);assert(e.isFile(),'dist contains non-regular file');return [p];
  });assert(lstatSync(root).isDirectory());
  const map=new Map(walk(root).sort().map(p=>{const b=readFileSync(p);return [relative(root,p),{sha256:sha256(b),bytes:b.length}];}));
  return {map,dist:sha256(JSON.stringify([...map].map(([p,v])=>[p,v.sha256])))};
}
// Authenticity boundary: hostcheck enrolls the SHA-256 of exact serialized receipt bytes
// independently BEFORE this call. Internal consistency is not authority to enroll a new run.
export function readClosedServerSize(receipt,distRoot,expectedSubject,expectedDist){
  const r=typeof receipt==='string'||Buffer.isBuffer(receipt)?JSON.parse(typeof receipt==='string'?readFileSync(receipt,'utf8'):receipt.toString('utf8')):receipt;
  keys(r,'schema','subject','dist','scope','provenance','observations','summary','rows','sockets');
  assert.equal(r.schema,'closed-server-size/v1');assert(hex(expectedSubject,40)&&hex(expectedDist,64));
  assert.equal(r.subject,expectedSubject);assert.equal(r.dist,expectedDist);assert.equal(r.scope,SIZE_SCOPE);
  keys(r.provenance,'archiveSHA256','memberSHA256');assert(hex(r.provenance.archiveSHA256,64));keys(r.provenance.memberSHA256,'SHA256SUMS','LIMITATIONS.md','admission.json','release.json','result.json','closure.json','network.ndjson','server.ndjson','targets.ndjson');
  assert(Object.values(r.provenance.memberSHA256).every(h=>hex(h,64)));
  // The visit's visual actor is not a size line, whether passed, failed, or absent.
  // This size-only record is not allowed to invent a browser tier or an exact transfer.
  const {actorPass:unused,...sizeFacts}=r.observations;
  assert.deepEqual(sizeFacts,{navigation:'single cold GET /',isolation:'dedicated HTTP/1 loopback server',tier:null,exactBrowserBytes:null});
  const {map,dist}=distInventory(distRoot);assert.equal(dist,expectedDist,'selected dist fingerprint');
  keys(r.summary,'requests','finishes','resourceTimingEntries','closedSockets','serverSummaryBytes','rawEncodedBodySanityBytes');
  assert(pos(r.summary.requests)&&r.summary.requests===r.rows.length&&r.summary.finishes===r.rows.length&&r.summary.resourceTimingEntries===r.rows.length);assert(pos(r.summary.closedSockets)&&r.summary.closedSockets===r.sockets.length);
  const urls=new Set(),bySocket=new Map();let encoded=0;
  for(const x of r.rows){
    keys(x,'path','file','sha256','socket','n','method','status','encoding','decodedBodyBytes','rtEncodedBodyBytes','browserFinishBytes','coverage');
    assert(!urls.has(x.path),'duplicate request URL');urls.add(x.path);
    assert(x.path==='/'||/^\/assets\/[A-Za-z0-9_.-]+$/.test(x.path));assert.equal(x.file,x.path==='/'?'index.html':x.path.slice(1));
    const f=map.get(x.file);assert(f&&x.sha256===f.sha256&&x.decodedBodyBytes===f.bytes,'dist file mismatch');
    assert.equal(x.method,'GET');assert.equal(x.status,200);assert(pos(x.socket)&&pos(x.n)&&pos(x.rtEncodedBodyBytes));
    assert(['identity','gzip','br'].includes(x.encoding));if(x.encoding==='identity')assert.equal(x.rtEncodedBodyBytes,f.bytes);
    if(x.coverage==='page RT and CDP finished')assert(pos(x.browserFinishBytes)&&x.browserFinishBytes>=x.rtEncodedBodyBytes);
    else {assert.equal(x.coverage,'worker RT size only; no matched browser finish');assert.equal(x.browserFinishBytes,null);assert(/\.worker-[\w-]+\.js$/.test(x.path));}
    encoded+=x.rtEncodedBodyBytes;assert(Number.isSafeInteger(encoded));
    const paths=bySocket.get(x.socket)||[];assert.equal(x.n,paths.length+1,'socket request ordinal');paths.push(x);bySocket.set(x.socket,paths);
  }
  assert.equal(r.rows[0].path,'/');assert.equal(encoded,r.summary.rawEncodedBodySanityBytes);
  let bytes=0;const ids=new Set();
  for(const s of r.sockets){
    keys(s,'id','bytesWrittenAtClose','requests');assert(pos(s.id)&&!ids.has(s.id));ids.add(s.id);
    const rows=bySocket.get(s.id);assert(rows?.length);assert.deepEqual(s.requests,rows.map(x=>x.path),'socket close paths vs requests');
    assert(pos(s.bytesWrittenAtClose)&&s.bytesWrittenAtClose>=rows.reduce((n,x)=>n+(x.browserFinishBytes??x.rtEncodedBodyBytes),0),'socket size sanity');bytes+=s.bytesWrittenAtClose;assert(Number.isSafeInteger(bytes));
  }
  assert.equal(ids.size,bySocket.size);assert.equal(bytes,r.summary.serverSummaryBytes,'independent socket closes vs summary');
  return {kind:'local closed-server ceiling',bytes,subject:r.subject,dist:r.dist,requests:urls.size,sockets:ids.size,observedTier:null,exactBrowserBytes:null};
}
