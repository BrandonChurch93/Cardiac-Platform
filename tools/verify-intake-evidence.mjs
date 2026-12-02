// Offline witness replay, not an intake simulator. No application slicing code
// is imported: derive the contour fingerprints from the indexed GLB triangles.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {basename,join} from 'node:path';
import {staticFingerprint} from './static-fingerprint.mjs';

const root=process.argv[2]??'out/work/phase-2-evidence/intake-e296b86';
const product=process.argv[3]??'.';
const pin='e296b86764d9491a31f6548abb65cf432a8618ac';
const bundle='34b5e7e5a34d82f4ca344766a4f8bd3e02e6a11acf0cfd0496fe674ff3207b5e';
const sha=b=>createHash('sha256').update(b).digest('hex');
function recorded(name,expected){
  const b=readFileSync(join(root,name));assert.equal(sha(b),expected,name);return JSON.parse(b);
}
const first=recorded('owner.json','9fa59da8994835d9df75aa70b1804c2bff60025807f4b9fab59bca042fed801b');
const other=recorded('independent/intake.json','3072af58f251fc84a860ffd17343baed7ee74f14edfefbab3be3da61de8bd8b8');
assert.equal(staticFingerprint(join(product,'dist')),bundle,'Wrong production output for these visits');
assert.equal(first.product,pin);assert.equal(other.rev,pin);assert.equal(other.bundleSha256,bundle);
const cfg=JSON.parse(readFileSync(join(product,'config/showcase.json'))),w=cfg.cases.wren;
const glb=readFileSync(join(product,'src/world/heart/cardiac-atlas.glb'));
assert.equal(sha(glb),'923b5b90832dcd5384cbc1b065825c1869e57fdee1b482d86bc3a893395ae6bc');
const size=glb.readUInt32LE(12),doc=JSON.parse(glb.subarray(20,20+size)),bin=size+28;
function geometry(name){
  const m=doc.meshes.find(m=>m.name===name);assert.equal(m.primitives.length,1);
  const p=m.primitives[0];
  const unpack=id=>{
    const a=doc.accessors[id],v=doc.bufferViews[a.bufferView];
    assert(!v.byteStride&&!a.sparse);const start=bin+(v.byteOffset??0)+(a.byteOffset??0);
    if(a.type==='VEC3'&&a.componentType===5126)return Array.from({length:a.count},(_,i)=>
      [0,4,8].map(off=>glb.readFloatLE(start+i*12+off)));
    assert.equal(a.type,'SCALAR');assert([5123,5125].includes(a.componentType));
    const width=a.componentType===5125?4:2;
    return Array.from({length:a.count},(_,i)=>glb.readUIntLE(start+i*width,width));
  };
  return {vertices:unpack(p.attributes.POSITION),faces:unpack(p.indices)};
}
const outer='Fused epicardium and outflow walls';
const meshes=Object.fromEntries([outer,'LV','RV'].map(name=>[name,geometry(name)]));
const ys=meshes[outer].vertices.map(v=>v[1]);
const low=ys.reduce((a,b)=>Math.min(a,b),Infinity),high=ys.reduce((a,b)=>Math.max(a,b),-Infinity);
function outline(name,slice,dx=0,dz=0){
  const y=low+(slice-.5)*(high-low)/w.scans.mri.slices.value;
  const {vertices,faces}=meshes[name];let hash=2166136261,segments=0;
  for(let i=0;i<faces.length;i+=3){
    const tri=[vertices[faces[i]],vertices[faces[i+1]],vertices[faces[i+2]]];
    const cross=[];
    for(let j=0;j<3;j++){
      const a=tri[j],b=tri[(j+1)%3];if((a[1]>y)===(b[1]>y))continue;
      const t=(y-a[1])/(b[1]-a[1]);
      cross.push(a[0]+t*(b[0]-a[0])+dx,a[2]+t*(b[2]-a[2])+dz);
    }
    if(!cross.length)continue;
    assert.equal(cross.length,4);segments++;
    for(const n of cross)hash=Math.imul(hash^Math.round(n*1000),16777619);
  }
  assert(segments>0);return {id:(hash>>>0).toString(16).padStart(8,'0'),segments};
}
// Explicit test fixtures, not a reconstruction of any person's scan or contour.
const focus=w.twinReview.slice.value,build=w.twinBuild.slice.value;
const fixtures={A:[Math.round(.68*focus),'LV',-2.5,0],B:[focus,outer,0,2],
  C:[Math.round((focus+build)/2),'RV',2,-1],D:[build,outer,-1,-2]};
const refs={},props={},exterior={};
for(const [id,[i,name,dx,dz]] of Object.entries(fixtures)){
  refs[id]=outline(name,i);props[id]=outline(name,i,dx,dz);exterior[id]=outline(outer,i);
  assert.notEqual(refs[id].id,props[id].id);
  for(const visit of first.checks){
    const f=visit.flags[id];assert.equal(f.i,i);assert.equal(f.external,exterior[id].id);
    assert.deepEqual(f.paths['#a9ead7'],refs[id]);assert.deepEqual(f.paths['#e7a26e'],props[id]);
  }
}
const signature=w.signoffs.find(v=>v.id==='twin-signed'),stamp=[signature.what,signature.who,signature.when].join('. ');
assert.equal(w.twinReview.toReview.value,4);
assert.deepEqual(first.checks.map(v=>[v.size,v.viewport.width,v.viewport.height]),[['phone',390,844],['wide',1920,1080]]);
for(const v of first.checks){
  assert.deepEqual(v.gates.map(g=>[+g.remaining,g.signControls]),[[3,0],[2,0],[2,0],[1,0],[0,0],[0,1]]);
  assert(v.held[2].endsWith('Held for recheck · unresolved'));
  assert(v.held[3].endsWith('Proposed outline · '+props.D.id));
  assert(v.history[2].endsWith('Held for recheck → Reconstructed edge · '+refs.C.id));
  assert(v.history[3].endsWith('Proposed outline → Reconstructed edge · '+refs.D.id));
  assert.equal(v.signature,stamp);assert(v.sameHeart);
  assert.deepEqual(v.scope.directReview,{remaining:'4',decisions:0,signControls:0});assert.equal(v.scope.reloadFindingsDecisions,0);
  assert.equal(v.scope.otherIntakeRoutes.length,3);
  for(const x of v.scope.otherIntakeRoutes)assert.deepEqual([x.sections,x.history,x.seriesActions,x.reviewActions],[0,0,0,0]);
  assert.deepEqual(Object.values(v.scope.captureShell),[0,0,0]);assert(v.disclaimer.includes('Not a medical device.'));
  assert.deepEqual(v.slice.map(s=>s.i),[build,build+1,build]);assert.deepEqual(v.slice[0],v.slice[2]);
  assert.notEqual(v.slice[0].rgba,v.slice[1].rgba);
  assert.deepEqual(v.layers.map(row=>row[0]),['both','image','reference','proposal','both']);
  assert.equal(v.layers[0][1],v.layers[4][1]);assert.equal(new Set(v.layers.map(row=>row[1])).size,4);
}
assert(first.requests.length>0&&first.requests.every(([,method,path])=>['GET','HEAD'].includes(method)&&path.startsWith('/')&&!path.startsWith('//')));
for(const a of [first.errors,first.faults,first.uploads,first.downloads,first.denials,other.errors,other.downloads,other.outbound])assert.deepEqual(a,[]);
assert.deepEqual(other.viewport,{width:375,height:667});assert(other.sameCanvas&&other.sliceCheck.returned);
assert.equal(other.sliceCheck.initial.exterior,exterior.D.id);assert.equal(other.sliceCheck.next.exterior,outline(outer,build+1).id);
assert.notEqual(other.sliceCheck.initial.raster,other.sliceCheck.next.raster);
assert.deepEqual(other.routes,['IN-2','FI-1','TW-1','TW-2','TW-3','TW-4','FI-1']);
assert.deepEqual(other.decisions.map(d=>[d.id,d.decision,d.remaining,d.canSign]),[
  ['D','hold',4,false],['C','keep',3,false],['A','correct',2,false],
  ['B','correct',1,false],['D','correct',0,false],['C','correct',0,true]]);
for(const d of other.decisions){
  assert.equal(d.evidence.slice,fixtures[d.id][0]);assert.equal(d.evidence.exterior,exterior[d.id].id);
  const chosen=d.decision==='hold'?'unresolved':(d.decision==='keep'?props:refs)[d.id].id;
  assert(d.row.endsWith(' · '+chosen));
}
assert(other.finalLog[2].endsWith('Proposed outline → Reconstructed edge · '+refs.C.id));
assert(other.finalLog[3].endsWith('Held for recheck → Reconstructed edge · '+refs.D.id));
assert.equal(other.signature,stamp);
let images=0;
for(const [dir,rows] of [['owner',first.images],['independent',other.shots]]){
  for(const row of rows){
    const name=row.name??row.label+'.png';assert.equal(basename(name),name);
    const b=readFileSync(join(root,dir,name));assert.equal(sha(b),row.sha256);
    assert.equal(b.readUInt32BE(0),0x89504e47);assert.equal(b.readUInt32BE(16),row.width);assert.equal(b.readUInt32BE(20),row.height);images++;
  }
}
assert.equal(images,5);assert(first.passed&&other.passed);
console.log(`Matched four reconstructed and four shifted native contour IDs to original atlas triangles; verified two opposite decision histories, three viewports and ${images} original stills. No patient images or new render. Manual export is a separate check.`);
