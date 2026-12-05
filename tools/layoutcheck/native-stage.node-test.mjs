import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {copyFileSync,linkSync,mkdtempSync,readFileSync,rmSync,symlinkSync,unlinkSync,writeFileSync} from 'node:fs';
import {dirname,join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {checkBracket,consumeNativeStage,heightObservation,measureBand} from './native-stage.mjs';
import {inventory} from './inventory.mjs';

const cli = fileURLToPath(new URL('./records.mjs',import.meta.url));
const root = dirname(dirname(dirname(cli)));
const git = (...args) => execFileSync('git',args,{cwd:root,env:{...process.env,GIT_NO_REPLACE_OBJECTS:'1',GIT_NO_LAZY_FETCH:'1'}});
const rev = ref => git('rev-parse',ref).toString().trim();
const box = (left,top,right,bottom) => ({left,top,right,bottom,width:right-left,height:bottom-top});
function run(args) {
  const p = spawnSync(process.execPath,[cli,'--json',...args],{encoding:'utf8',maxBuffer:8*1024*1024});
  assert.ifError(p.error);
  return {code:p.status,...JSON.parse(p.stdout)};
}
function rejected(p,pattern) {
  assert.equal(p.code,2); assert.equal(p.complete,false); assert.match(p.inputError,pattern);
  assert.equal(p.evidence,null); assert.equal(p.counts.withoutObservations,1672);
}

test('only contiguous full-width leading background rows count; preserve 2px padding and round native edges', () => {
  const w=10,h=12,rgb=Buffer.alloc(w*h*3,40);
  // Synthetic canvas from (2,1) to (8,11), half-open: three flat top rows,
  // then just one different blue channel in the very last pixel of row 4.
  for (let y=1;y<11;y++) rgb.fill(7,(w*y+2)*3,(w*y+8)*3);
  rgb[(w*4+7)*3+2] = 8;
  const b = box(1.51,0.51,7.51,10.51);
  assert.deepEqual(measureBand(rgb,w,h,b),{rasterBox:[2,1,8,11],backgroundRgb:[7,7,7],
    leadingRows:3,exactRun:true,pixelUpperBoundCssPx:9});
  rgb[(w*4+7)*3+2] = 7; // all background: cannot identify a nonempty paint
  assert.equal(measureBand(rgb,w,h,b).pixelUpperBoundCssPx,null);
  rgb[(w*1+2)*3] = 8; // no leading band at all
  assert.equal(measureBand(rgb,w,h,b).pixelUpperBoundCssPx,null);
  assert.throws(() => measureBand(rgb,w,h,box(1.2,1,1.3,8)),/empty rounded/);
  assert.throws(() => measureBand(rgb,w,h,box(-0.2,1,3,8)),/invalid/);
  assert.throws(() => measureBand(rgb.subarray(1),w,h,b),/invalid/);
});
test('a background run extending outside either canvas edge is not a native upper bound', () => {
  const w=8,h=8,b=box(2,1,6,7),rgb=Buffer.alloc(w*h*3,100);
  for(let y=1;y<7;y++) rgb.fill(5,3*(w*y+2),3*(w*y+6));
  rgb[(w*4+2)*3]=6;
  for (const x of [1,6]) {
    const bytes=Buffer.from(rgb); bytes.fill(5,(w*3+x)*3,(w*3+x)*3+3);
    const m=measureBand(bytes,w,h,b);
    assert.equal(m.leadingRows,3); assert.equal(m.exactRun,false); assert.equal(m.pixelUpperBoundCssPx,null);
  }
  const full=Buffer.alloc(w*h*3,5); full[3*(3*w)]=6;
  assert.equal(measureBand(full,w,h,box(0,0,w,h)).pixelUpperBoundCssPx,7);
});
test('equality is inconclusive, a missing pixel cap is not zero, and one observed pose can refute the clause', () => {
  const tall={canvasUpperBoundCssPx:9,pixelUpperBoundCssPx:null}, equal={...tall,pixelUpperBoundCssPx:7};
  assert.equal(heightObservation([tall,equal,tall],7).result,'inconclusive');
  assert.equal(heightObservation([tall,equal,tall],7.01).result,'failed');
  assert.equal(heightObservation([tall],10).result,'failed');
  assert.throws(()=>heightObservation([],1),/invalid/);
});
test('both bracket validations depend on screen, path, case, real viewports and recomputed clipping', () => {
  const cell={path:'/example/',screen:'X-1',width:10,height:20}, screen={case:'sample',heartState:'quiet'};
  const g={code:'X-1',pathname:'/example/',query:'',atlas:{screen:'X-1',case:'sample',heartState:'quiet',heartReady:'true',
    section:'',fixture:'phase-1-atlas-heart',triangles:'4'},count:1,dpr:1,motionReduced:false,scroll:[0,0],
    viewport:{width:10,height:20},visual:{width:10,height:20,scale:1},canvas:box(-2,1,12,25),
    visibleCanvas:{...box(1,1,9,20),clipAncestors:[{rect:box(1,5,9,9),x:true,y:false}]}};
  checkBracket(g,cell,screen);
  for (const change of [g=>g.code='X-2',g=>g.pathname='/alias/',g=>g.atlas.screen='X-2',g=>g.atlas.case='other',
    g=>g.atlas.heartReady='false',g=>g.atlas.heartState='other',g=>g.query='?capture',g=>g.dpr=2,
    g=>g.visual.scale=0.5,g=>g.viewport.width=9,g=>g.count=2,g=>g.scroll[0]=1,g=>g.motionReduced=true,
    g=>g.visibleCanvas.clipAncestors[0].y=true,g=>g.visibleCanvas.height--]) {
    const wrong=structuredClone(g); change(wrong); assert.throws(()=>checkBracket(wrong,cell,screen));
  }
});
test('native is explicit, mutually exclusive, cannot consume a fabricated verdict or stdin', t => {
  const dir=mkdtempSync(join(tmpdir(),'stage-synthetic-')); t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const file=join(dir,'audit.json');
  writeFileSync(file,JSON.stringify({complete:true,passed:1672,rows:[]}));
  rejected(run(['--native-stage',file]),/unregistered/);
  rejected(run(['--receipt',file,'--native-stage',file]),/exactly one/);
  rejected(run(['--native-stage','-']),/original audit/);
  const empty=run([]); assert.equal(empty.code,1); assert.equal(empty.counts.withoutObservations,1672);
  assert.equal(empty.historicalSubject,false); assert.equal(empty.readerCheckout.tree,empty.tree);
});

// Optional, read-only replay on private originals. No assets, identifiers
// from media generators, derived JSON, captures or reports belong in source.
const {LAYOUT_STAGE_AUDIT:audit,LAYOUT_STAGE_DIST:dist} = process.env;
test('complete pin, all originals, exact cell scope; source, config, dist, missing and swapped last frame reject atomically',
  {skip:!(audit && dist)}, async t => {
  const raw=JSON.parse(readFileSync(audit)),source=raw.rev,args=['--native-stage',audit,'--dist',dist,'--source',source];
  const actual=run(args);
  assert.equal(actual.code,1); assert.equal(actual.complete,false); assert.equal(actual.inputError,null);
  assert.deepEqual(actual.counts,{total:1672,passed:0,failed:18,unproven:1654,notApplicable:0,
    withObservations:18,withoutObservations:1654,partiallyObservedUnproven:0});
  assert.equal(actual.tree,rev(source+'^{tree}')); assert.equal(actual.readerCheckout.source,rev('HEAD'));
  assert.equal(actual.historicalSubject,source!==actual.readerCheckout.source);
  const e=actual.evidence; assert.equal(e.originals,63); assert.equal(e.acceptedTuples,21);
  assert.equal(e.distinctPngDigests,56);
  for(const v of e.visits) {
    const c=actual.cells.find(c=>c.id===v.tuple+'/stage');
    assert.equal(v.samples.length,3); assert.equal(v.path,c.path); assert.deepEqual(v.viewport,[c.width,c.height]);
    assert.equal(v.applicable,c.band==='wide');
    assert.ok(v.samples.every(s=>s.exactRun && s.pixelUpperBoundCssPx>0));
    if(v.applicable) {
      assert.equal(c.status,'failed');
      assert.ok(v.samples.every(s=>s.pixelUpperBoundCssPx < c.observations[0].minimumCssPx));
    } else assert.equal(c.status,'unproven');
  }
  for(const [tuple,cap] of [['FI-4/wide',600],['PL-2/wide',585]])
    assert.deepEqual(e.visits.find(v=>v.tuple===tuple).samples.map(s=>s.pixelUpperBoundCssPx),[cap,cap,cap]);
  // Neither another commit nor the later reader checkout is the subject.
  rejected(run(args.with(5,rev(source+'^'))),/source or tree mismatch/);
  if (source !== rev('HEAD')) rejected(run(args.slice(0,4)),/source or tree mismatch/);
  const dir=mkdtempSync(join(tmpdir(),'stage-negative-')); t.after(()=>rmSync(dir,{recursive:true,force:true}));
  rejected(run(args.with(3,dir)),/static build fingerprint/);
  const configBytes=git('show',source+':config/showcase.json'),config=JSON.parse(configBytes);
  const direct={audit,dist,source,tree:actual.tree,configBlob:actual.configBlob,configBytes,config,cells:inventory(config)};
  for(const wrong of [{tree:'wrong'},{configBlob:'wrong'},{configBytes:Buffer.concat([configBytes,Buffer.from(' ')])}])
    await assert.rejects(consumeNativeStage({...direct,...wrong}),/mismatch/);
  assert.ok(direct.cells.every(c=>c.observations.length===0));
  const file=join(dir,'audit.json'); copyFileSync(audit,file);
  const samples=raw.rows.flatMap(row=>row.samples);
  // Link immutable originals; never edit a link. Exercise rejection late,
  // after 62 valid frames, not merely a missing first input.
  const privateCopy = (from,to) => {
    try { linkSync(from,to); }
    catch(e) { if(e.code !== 'EXDEV') throw e; copyFileSync(from,to); }
  };
  for(const s of samples.slice(0,-1)) privateCopy(resolve(dirname(audit),s.name),join(dir,s.name));
  const last=join(dir,samples.at(-1).name);
  rejected(run(args.with(1,file)),/required input not found/);
  privateCopy(resolve(dirname(audit),samples[0].name),last);
  rejected(run(args.with(1,file)),/original PNG digest mismatch/);
  unlinkSync(last); symlinkSync(resolve(dirname(audit),samples.at(-1).name),last);
  rejected(run(args.with(1,file)),/regular file/);
  const changed=structuredClone(raw); changed.rows[0].samples[0].before.dpr=2;
  writeFileSync(file,JSON.stringify(changed)); rejected(run(args.with(1,file)),/unregistered/);
});
