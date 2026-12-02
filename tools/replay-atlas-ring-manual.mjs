// Manual portion only. Certify the exact candidate's bytes and rebuild the
// original independent result; a green run does not certify the other screens.
import assert from 'node:assert/strict';
import {execFileSync as exec} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdtempSync,readFileSync as read,realpathSync,rmSync,writeFileSync as write} from 'node:fs';
import {isAbsolute,join,relative,resolve} from 'node:path';
import {staticFingerprint} from './static-fingerprint.mjs';

const product=resolve(process.argv[2]??'.');
const raw=realpathSync(process.argv[3]??'out/work/phase-2-evidence/intake-ring-3a82540/manual-14ecfb4');
const pin='3a82540702d48a56da9f19ab3f376d6b2c341589', parent='694d4c6775ce21ac01bee89ca003338946f4cee1';
const build='3c6e23c19fb2016ef661e83d795d541688b228c4f0c13013d8465e32b25956f5';
const witness='14ecfb436c0d2819bc16983e6c241f30028f2789', folder='src/scenes/manual-case-audit/dialog-return';
const sha=b=>createHash('sha256').update(b).digest('hex');
const manifests=[
  ['tw',38,'1c76753698658df0f4acb492eaeaf95143510e21b6e78c777b9376c5929528ba'],
  ['pl-375',42,'53c58958575616737aa8e7a2ca5b9529ba2377b5500c4420af5dc3ab944991cc'],
  ['pl-390',42,'d7a60774840a139b9b8b41a604ceb75cd9a1e9f041a4e9356cdee50ff17921fb'],
  ['signed',152,'280b385922eef98b2766eae473ef3ef10758e6f47934366bff3ae7fe47eba03b']
];
assert.equal(staticFingerprint(join(product,'dist')),build,'Wrong built visitor for the 3a manual evidence');
const used=new Set();
for(const [id,n,hash] of manifests){
  const bytes=read(join(raw,`manifest-${id}.json`));assert.equal(sha(bytes),hash,`${id} manifest`);
  const entries=Object.entries(JSON.parse(bytes));assert.equal(entries.length,n);
  for(const [name,digest] of entries){
    assert(!isAbsolute(name)&&!name.split('/').some(s=>s===''||s==='.'||s==='..')&&!used.has(name),name);
    const path=realpathSync(join(raw,name));assert.equal(relative(raw,path),name,'Unregistered evidence target: '+name);
    assert.equal(sha(read(path)),digest,name);used.add(name);
  }
}
assert.equal(used.size,274);

// Keep the temporary ESM under this tool's own dependency tree, so the raw
// proofs can live on another disk without installing packages into them.
const dir=mkdtempSync(new URL('./.atlas-ring-',import.meta.url));
try{
  const fromWitness=file=>exec('git',['show',`${witness}:${folder}/${file}`]);
  const binder=fromWitness('leaf-bind.mjs'),expected=fromWitness('leaf-3a.json');
  assert.equal(sha(binder),'7b2d84249c125fb63b0a5cf9e73457b19f87767dd3ff91b262c86882fd4224a8');
  assert.equal(sha(expected),'6211edca562ee882a49b86404c5054783b0c079f45d4ebaf74e877637ca9b8db');
  const script=join(dir,'leaf-bind.mjs'),result=join(dir,'result.json');write(script,binder);
  exec(process.execPath,[script,raw,result],{maxBuffer:8<<20});
  const bytes=read(result);assert(bytes.equals(expected),'Independent native replay differs from its frozen receipt');
  const r=JSON.parse(bytes);assert.deepEqual(r.pins,[parent,pin]);assert.equal(r.digests[1],build);
  assert.deepEqual([r.tw.length,r.pl.length,r.signed.length],[6,32,4]);
  for(const p of r.tw){
    assert.deepEqual([p.after.unsafe,p.after.n,p.after.inkBad,p.after.ink,p.after.rows,p.box[3]],
      [0,432,0,229,[p.top+4,p.top+41],44]);
    assert.deepEqual([p.before.unsafe,p.changed,p.chipText,p.context,p.textMatch],
      p.top===0?[0,1070,0,0,0]:[250,2894,513,1061,1574]);
  }
  for(const s of r.signed){
    const g=s.guards;assert.deepEqual([g.sketchRefusal,g.wrongID,g.wrongSurname,g.dock].map(x=>x.downloads),[0,0,0,1]);
    assert.equal(s.download.bytes,2335);assert.equal(s.download.sha256,'ffb6db8e42b8d92cff01c2dc577f3935774913c58a738030495e37329cb04442');
    assert.deepEqual(s.violations,[]);assert.deepEqual(s.guideEntries,[]);
    assert.equal(s.pills.length,8);const changed=s.pills.filter(p=>p.different!==0);
    assert.deepEqual(changed.map(p=>[p.f,p.different,p.exterior,p.corner]),
      s.cell==='1920-reduce'?[]:[['pill-ordinary-next-paints.png',9450,0,0]]);
  }
  console.log('Verified 3a manual evidence: 274 originals, six outline pairs, 32 adjacent plan pairs and four guarded 2,335-byte handoffs. Three second-paint button frames differ; 29/32 match. No broad/guide/film verdict.');
}finally{rmSync(dir,{recursive:true,force:true});}
