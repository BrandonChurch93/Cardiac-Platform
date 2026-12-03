const {test}=process.env.VITEST_WORKER_ID?await import('vitest'):await import('node:test');
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync as read,writeFileSync as write,unlinkSync,symlinkSync,readdirSync as ls,mkdirSync,copyFileSync} from 'node:fs';
import {copyDetachedFixture} from './test-support/detached-fixture.mjs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {replayCurrentManual,withCurrentManual} from './current-manual-witness.mjs';
const product=resolve(process.env.CARDIAC_MANUAL_PRODUCT??'.');
// JSON array of four unpacked packet directories; no private paths or evidence shipped in source.
const env=process.env.CARDIAC_MANUAL_FOUR,roots=env?JSON.parse(env):[];
const privateOnly={skip:!env,timeout:60000};
const clause='four independent guarded local handoffs and press states';
const other='protected touch/keyboard/contour, chart, sticky-header, first-entry, fit and dialog returns; outline focus and gallery/fallback journeys';
const held=Object.freeze({native:{status:'unchanged'},guide:{status:'unchanged'},aggregate:'HOLD',unresolved:clause+'; '+other});
async function scratch(fn){const d=mkdtempSync(join(tmpdir(),'cpu-manual-test-'));try{return await fn(d);}finally{rmSync(d,{recursive:true,force:true});}}
function json(p,f){const o=JSON.parse(read(p));f(o);write(p,JSON.stringify(o));}
test('one file is not four independent sittings',async()=>{
 await assert.rejects(replayCurrentManual(product,[]),/Four original/);
 await assert.rejects(replayCurrentManual(product,Array(4).fill('.')),/distinct sitting/);
});
test('missing private evidence leaves the manual and other families held without modifying the input',async()=>{
 const r=await withCurrentManual(held,product,[]);assert.equal(r.manual.status,'HOLD');assert.equal(r.aggregate,'HOLD');
 assert.equal(r.broadOperator,'HOLD');assert.equal(r.unresolved,held.unresolved);assert.equal(held.manual,undefined);
 await assert.rejects(withCurrentManual({...held,aggregate:'PASS'},product,[]),/held parent/);
});
test('four pinned native sittings, actual GUID bytes and eight worker-loops projections',privateOnly,async()=>{
 const r=await replayCurrentManual(product,roots);assert.equal(r.status,'VERIFIED');
 assert.deepEqual(r.rows.map(x=>x.cell).sort(),['1920x1080/reduce','375x667/no-preference','375x667/reduce','390x844/reduce']);
 assert.equal(r.rows.filter(x=>x.phoneDrillAndChecklist).length,3);assert.equal(r.screenAggregate,'HOLD');assert.equal(r.broadOperator,'HOLD');
 assert.equal(new Set(r.rows.map(x=>x.raw)).size,4);
 for(const x of r.rows){assert.equal(x.nativePoses,15);assert.equal(x.pressStates,8);assert.deepEqual(x.workers,[[26,3,0,0],[26,1,16.899494936611667,7]]);}
});
test('independent source-only integration removes only its clause, keeps other holds intact',privateOnly,async()=>{
 const r=await withCurrentManual(held,product,roots);assert.equal(r.manual.status,'VERIFIED');assert.equal(r.aggregate,'HOLD');
 assert.equal(r.unresolved,other);assert.equal(r.broadOperator,'HOLD');assert.equal(r.native,held.native);assert.equal(r.guide,held.guide);
});
test('same authenticated sitting in a different folder cannot supply a missing cell',privateOnly,()=>scratch(async d=>{
 const copy=copyDetachedFixture(roots[0],join(d,'different-directory'));
 await assert.rejects(replayCurrentManual(product,[copy,roots[0],...roots.slice(2)]),/Four distinct authenticated/);
}));
test('refuse missing local distribution before reading a browser sitting',privateOnly,()=>scratch(async d=>{
 // Scratch Git worktree metadata and source symlinks are deliberately not enough to impersonate live dist.
 symlinkSync(join(product,'.git'),join(d,'.git'));mkdirSync(join(d,'dist'));write(join(d,'dist','index.html'),'placeholder');
 await assert.rejects(replayCurrentManual(d,roots),/Product input drift|Wrong live product distribution/);
}));
const edits=[
 ['screenshot-only package',d=>unlinkSync(join(d,'evidence/receipt.json'))],
 ['changed submitted identity or worker trace',d=>json(join(d,'evidence/receipt.json'),o=>{o.guardSamples.wrongID.fields=o.guardSamples.wrongSurname.fields;o.trace.runs[2].paths=[];})],
 ['altered actual GUID download, intact named save',d=>write(join(d,'downloads',ls(join(d,'downloads'))[0]),'{}')],
 ['one unreported browser download',d=>write(join(d,'downloads','extra'),'{}')],
 ['wrong same-size native state',d=>copyFileSync(join(d,'evidence/sketch-refusal-centered.png'),join(d,'evidence/pill-held-eight-paints.png'))],
 ['redirect to a real native file of the right hash',d=>{const p='evidence/pill-held-eight-paints.png';unlinkSync(join(d,p));symlinkSync(resolve(roots[0],p),join(d,p));}],
 ['swapped closure/capture manifest',d=>copyFileSync(join(roots[1],'SHA256SUMS'),join(d,'SHA256SUMS'))],
 ['summary alone',d=>{for(const n of ls(join(d,'evidence')))if(n!=='bound.json')unlinkSync(join(d,'evidence',n));}]
];
for(const [title,edit] of edits)test('reject '+title,privateOnly,()=>scratch(async d=>{
 const copy=copyDetachedFixture(roots[0],join(d,'modified'));edit(copy);
 await assert.rejects(replayCurrentManual(product,[copy,...roots.slice(1)]),/Original SHA|ENOENT|Redirected original|Final download census/);
}));
