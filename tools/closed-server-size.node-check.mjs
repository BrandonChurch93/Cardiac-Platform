import assert from 'node:assert/strict';
import test from 'node:test';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
import {mkdtempSync,readFileSync,writeFileSync,rmSync,lstatSync,cpSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {gzipSync} from 'node:zlib';
import {sha256,readClosedServerSize} from './closed-server-size.mjs';
import {reduceClosedServerSize} from './reduce-closed-server-size.mjs';
const dist=resolve(process.env.SELECTED_DIST||'dist');
const fixture=process.env.CLOSED_SERVER_RECEIPT||fileURLToPath(new URL('../kit/evidence/host-size/selected-2c72b0e/selected-closed-server-size.json',import.meta.url));
const bytes=readFileSync(fixture),receipt=JSON.parse(bytes),subject=receipt.subject,d=receipt.dist;
const check=r=>readClosedServerSize(r,dist,subject,d);
test('actor verdict is not a size predicate; this is a control, never an alternative enrolled visit',()=>{
  for(const verdict of [true,false,undefined]){
    const r=structuredClone(receipt);if(verdict===undefined)delete r.observations.actorPass;else r.observations.actorPass=verdict;
    assert.equal(check(r).bytes,4030521);
  }
});
test('enrollment fixture; path, Buffer and object intake agree',()=>{
  assert.equal(sha256(bytes),'07687b391f95877fa33749db45abf69c9495bfbe5ce6db07063a91b378b50ea8');
  const expected={kind:'local closed-server ceiling',bytes:4030521,subject,dist:d,requests:22,sockets:6,observedTier:null,exactBrowserBytes:null};
  for(const x of [receipt,fixture,bytes])assert.deepEqual(check(x),expected);
});
const mutations={
 'missing socket':r=>r.sockets.pop(),
 'duplicate socket':r=>r.sockets[1]=r.sockets[0],
 'dropped socket event with adjusted count':r=>{r.sockets.pop();r.summary.closedSockets--;},
 'missing resource':r=>r.rows.pop(),
 'dropping resource also adjusts counts':r=>{r.rows.pop();for(const k of ['requests','finishes','resourceTimingEntries'])r.summary[k]--;},
 'duplicate request':r=>r.rows[2]=r.rows[1],
 'relabeled server path':r=>r.rows[1].path='/assets/index-alt.js',
 'non-root route':r=>r.rows[0].path='/probe',
 'cache status':r=>r.rows[1].status=304,
 'redirect':r=>r.rows[1].status=302,
 'non-GET':r=>r.rows[1].method='HEAD',
 'external path':r=>r.rows[1].path='https://invalid.invalid/no',
 'socket ledger path mismatch':r=>r.sockets[0].requests.reverse(),
 'close counter not supported by server summary':r=>r.sockets[0].bytesWrittenAtClose++,
 'server summary not supported by close events':r=>r.summary.serverSummaryBytes++,
 'wrong decoded body':r=>r.rows[1].decodedBodyBytes++,
 'wrong identity-encoded bytes':r=>r.rows.find(x=>x.encoding==='identity').rtEncodedBodyBytes++,
 'mismatched hash':r=>r.rows[1].sha256='0'.repeat(64),
 'worker child event claimed as matched browser count':r=>r.rows.find(x=>x.browserFinishBytes===null).browserFinishBytes=301,
 'fake tier stamp':r=>r.observations.tier='balanced',
 'extra tier input':r=>r.tier='balanced',
 'socket sequence mismatch':r=>r.rows[1].n=937,
 'summary substitutes browser-exact measurement':r=>r.observations.exactBrowserBytes=r.summary.serverSummaryBytes
};
for(const [name,mutate] of Object.entries(mutations))test(name,()=>{const r=structuredClone(receipt);mutate(r);assert.throws(()=>check(r));});
test('wrong expected subject/dist, stale dist file, and bare scalar rejected',()=>{
  assert.throws(()=>readClosedServerSize(bytes,dist,'0'.repeat(40),d));
  assert.throws(()=>readClosedServerSize(bytes,dist,subject,'0'.repeat(64)));
  assert.throws(()=>check(4030521));
  const dir=mkdtempSync(join(tmpdir(),'unrelated-dist-'));try{writeFileSync(join(dir,'index.html'),'stale');assert.throws(()=>readClosedServerSize(bytes,dir,subject,d));}finally{rmSync(dir,{recursive:true});}
});
test('observed gzip footprints match locally compressed files (sanity check only; not observed wire bytes)',()=>{
  for(const x of receipt.rows.filter(x=>x.encoding==='gzip'))assert.equal(gzipSync(readFileSync(join(dist,x.file))).length,x.rtEncodedBodyBytes);
});
const original=process.env.CLOSED_SERVER_ORIGINAL;
test('original, directory/immutable manifest, exact byte replay + damaged source rejection',{skip:!original},()=>{
  const tmp=mkdtempSync(join(tmpdir(),'closed-server-original-test-'));try{
    const regenerated=reduceClosedServerSize(original,dist);
    assert.equal(JSON.stringify(regenerated,null,2)+'\n',bytes.toString());
    const orig=resolve(original),dir=join(tmp,'once');
    if(lstatSync(orig).isDirectory())cpSync(orig,dir,{recursive:true});
    else execFileSync('tar',['xzf',orig,'-C',tmp]);
    assert.deepEqual(reduceClosedServerSize(dir,dist),receipt);
    const s=join(dir,'server.ndjson'),prior=readFileSync(s);writeFileSync(s,prior.toString().split('\n').slice(1).join('\n'));
    assert.throws(()=>reduceClosedServerSize(dir,dist));
    const manifest=join(dir,'SHA256SUMS');writeFileSync(manifest,readFileSync(manifest,'utf8').replace(sha256(prior),sha256(readFileSync(s))));
    assert.throws(()=>reduceClosedServerSize(dir,dist),'self-rehashing raw input is insufficient');
  }finally{rmSync(tmp,{recursive:true});}
});
