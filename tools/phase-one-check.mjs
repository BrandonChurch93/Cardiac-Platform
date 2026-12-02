import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync, readFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {decodeProbeCode} from '../src/probe/code.js';

const json=p=>JSON.parse(readFileSync(p,'utf8'));
const string=p=>readFileSync(p,'utf8');
const sha=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const kept=(group,name)=>`out/kept/phase-1-${group}/${name}`;
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const add=(a,b)=>a+b;
const sumSightings=(entries,key)=>entries.map(x=>x[key].matched).reduce(add,0);
const surfaceInputs=['src/world/heart/*.ts','src/world/heart/*.glb','src/world/heart/*.field'];

// Replay measured receipts rather than starting another renderer. Changed product views
// must have fresh evidence, not a number typed into the config. Run from repository root.
export function checkPhaseOne(){
  const cfg=json('config/showcase.json'), log=json('kit/evidence/phase-1-checks.json'), holds=[];
  const line=(name,fn)=>{try{const message=fn();console.log(`VERIFIED: ${name}${message?` — ${message}`:''}`);}
    catch(e){holds.push(`${name}: ${e.message}`);}};
  line('approved inputs and physical entry paths',()=>{
    execFileSync(process.execPath,['tools/validate.mjs'],{stdio:'inherit'});
    execFileSync(process.execPath,['tools/route-files.mjs'],{stdio:'inherit'});
  });
  line('heart test delivered and reviewed',()=>{
    const h=json(kept('heart','heartpack.json')),file=json(kept('heart','MANIFEST.json')).files['heartpack.json'];
    assert.equal(sha(kept('heart','heartpack.json')),file.sha256);
    assert.equal(h.reviewInfo.samples,cfg.capture.tiers.review.samples);assert.equal(h.visitor.tier,'balanced');
    assert.equal(h.beats,2);assert.equal(h.frames,Math.round(h.beats*60*cfg.film.fps/cfg.heart.beat.restBpm));
    assert.equal(Number(h.encoded.streams[0].nb_read_frames),h.frames);assert.equal(h.matched.length,2);
    assert(h.matched.every(m=>m.matchedHeightPx>0&&m.paths.length===3));assert.equal(log.heartTest.freshReaders,3);
    const faults=string('kit/FAULTS.md');assert(log.heartTest.faults.every(id=>faults.includes(id)));
    assert(existsSync(log.status));assert(log.heartTest.route.startsWith('live'));
    const archive='out/work/delivery/p1-evidence/Cardiac Platform - Heart study 01 - Comparison pack.zip';
    if(existsSync(archive))assert.equal(sha(archive),log.packSha256);
    if(log.currentMovingStudy){
      const current=log.currentMovingStudy,pack=json(current.receipt);
      assert.equal(current.revision,pack.commit);assert.equal(current.clipSha256,pack.clipSha256);
      assert.equal(pack.reviewInfo.samples,cfg.capture.tiers.review.samples);assert.equal(pack.beats,2);
      assert.equal(Number(pack.encoded.streams[0].nb_read_frames),h.frames);
    }
    return 'two beats, both settings, three fault reports; no numerical score';
  });
  line('signed-out probe and private delivery',()=>{
    const p=json(kept('probe','080b83c-probe.json')),d=json('kit/evidence/phase-1-offline-device.json');
    assert.equal(sha(kept('probe','080b83c-probe.json')),json(kept('probe','MANIFEST.json')).files['080b83c-probe.json'].sha256);
    assert.equal(p.httpStatus,200);assert.equal(p.route,cfg.routes.probe);assert.deepEqual(p.requestsAfterOffline,[]);
    assert.deepEqual(p.pageErrors,[]);assert.deepEqual(decodeProbeCode(p.code),p.decoded);
    const offline=`out/work/delivery/p1-evidence/${d.name}`;if(existsSync(offline))assert.equal(sha(offline),d.sha256);
    return 'Cloud-only; no hardware rating inferred; publication withheld';
  });
  line('screen sweep',()=>{
    const s=log.screens,count=cfg.screens.length+cfg.site.sections.length,n=count*Object.keys(cfg.layout.sizes).length;
    assert.equal(s.failed,0);assert.equal(n,s.uniqueCaptures);assert.deepEqual(Object.keys(s.cleanBySize).sort(),Object.keys(cfg.layout.sizes).sort());
    assert(Object.values(s.cleanBySize).every(x=>x===count));
    const receipt=string(`src/scenes/route-audit/${s.source.slice(0,7)}-receipt.md`);assert(receipt.includes(s.reportSha256));
    assert.equal(git('diff','--name-only',s.source,'--',...surfaceInputs,'src/app','src/ui','src/copy','src/site'),'','Heart or screen source changed; re-audit the rendered routes');
    const raw=`out/work/phase-1-evidence/${s.source.slice(0,7)}-layout.json`;
    if(existsSync(raw)){
      assert.equal(sha(raw),s.reportSha256);const a=json(raw);assert.equal(a.rev,s.source);assert(a.passed);
      assert.deepEqual(a.errors,[]);assert.equal(a.clean,n);assert.equal(new Set(a.rows.map(x=>x.sha256)).size,n);
      const observed=new Set(a.rows.filter(x=>x.faults.length===0).map(x=>`${x.size}/${x.code}`));
      for(const size of Object.keys(cfg.layout.sizes))for(const {code} of [...cfg.screens,...cfg.site.sections])assert(observed.has(`${size}/${code}`));
    }
    return `${n} separately hashed captures on the recorded product pin, not an artistic verdict`;
  });
  line('grid edit is available on the local review',()=>{
    const g=json(kept('grid','encoded-grid.json'));assert.equal(g.audioStreams,0);
    assert.equal(g.decodedFrames,cfg.film.length.planningSeconds*cfg.film.fps);assert.equal(g.caseShots.length,6);
    assert(string('review/working/index.html').includes('src="media/silent-grid.mp4"'));
    assert.equal(sha('review/working/media/silent-grid.mp4'),g.sha256,'Private edit missing or changed; restore the recorded local grid file');
    return 'silent drawings on the default grid, not the film-approval cut';
  });
  line('two-painter text reading study',()=>{
    const t=json('src/scenes/readability/reading-result.json'),m=json('src/scenes/readability/motion-result.json');
    assert.deepEqual(t.errors,[]);assert(t.tests.length>0&&t.tests.every(x=>x.capPass&&x.withinSlant&&x.panelInsideStage));
    assert.deepEqual([...new Set(t.tests.map(x=>x.mode))].sort(),['DOM','SDF']);
    assert(m.runs.length===2&&m.runs.every(r=>r.frames>1));assert.deepEqual(m.blocked,[]);
    assert.equal(log.reading.blindFixedPlates,4);
    return `${t.tests.length} geometry tests; exact OCR ${sumSightings(t.tests,'ocr')}/${t.tests.map(x=>x.ocr.total).reduce(add,0)} whole-panel; resting plates read separately`;
  });
  line('all-frame visitor limits',()=>{
    const r=json(log.visitorBudgetReceipt);assert.equal(sha(log.visitorBudgetReceipt),log.visitorBudgetReceiptSha256);
    const raw=`out/work/phase-1-evidence/${r.subject.slice(0,7)}-budget-raw.json`;if(existsSync(raw))assert.equal(sha(raw),r.rawSha256);
    assert.equal(r.offlineValidation,'PASS');assert.equal(r.framesRequested,cfg.perf.probeFrames);
    assert.equal(sha('src/world/heart/cardiac-atlas.glb'),r.atlasSha256,'Visitor asset changed; remeasure all four tiers');
    assert.equal(git('diff','--name-only',r.subject,'--',...surfaceInputs,'src/core'),'','Visible workload changed; remeasure it before accepting the caps');
    assert.equal(r.results.length,cfg.perf.tiers.length);
    for(const [i,x] of r.results.entries()){
      const tier=cfg.perf.tiers[i];assert.equal(x.tier,tier.id);assert.equal(x.samples,tier.samples);
      const b=cfg.perf.budgets[x.tier],w=cfg.layout.sizes.wide,W=w.width*tier.pixelRatioMax,H=w.height*tier.pixelRatioMax;
      assert.equal(b.maxDrawCalls,4*Math.ceil(x.cold.calls*1.25/4));assert.equal(b.maxTriangles,10000*Math.ceil(x.cold.triangles*1.25/10000));
      assert.equal(b.maxTextureMb,4*Math.ceil((x.fixedBytes+28*W*H)*1.3/4e6));
    }
    return 'warm and cold draws counted; wide memory is a calculated allowance, not physical VRAM';
  });
  line('passing native close-up on the current surface',()=>{
    const a=json(log.closeUpAssessment),p=json(join(dirname(log.closeUpAssessment),a.receipt));
    assert.equal(p.revision,a.revision);assert.equal(p.info.samples,cfg.capture.tiers.final.samples);
    const image=p.image??{width:p.info.width,height:p.info.height,sha256:p.pngSha256};
    assert.match(image.sha256,/^[a-f0-9]{64}$/);assert.deepEqual([image.width,image.height],[cfg.formats.final.width,cfg.formats.final.height]);
    assert(a.visualResult==='pass'&&Number.isFinite(a.narrowestPassingMm)&&a.narrowestPassingMm>0,
      `No passing field: last inspected ${p.view.fieldWidthMm} mm / ${image.width}×${image.height} / ${p.info.samples} samples. ${a.visualResult}.`);
    assert.equal(cfg.film.closeUp.minFieldMm,a.narrowestPassingMm);assert.equal(p.view.fieldWidthMm,a.narrowestPassingMm);
    assert.equal(sha('src/world/heart/cardiac-atlas.glb'),p.glbSha256);assert.deepEqual(p.errors,[]);
    assert.equal(git('diff','--name-only',a.revision,'--',...surfaceInputs,'src/core','src/main.ts'),'','Heart or capture code changed since the macro witness');
    return 'the actual inspected field, not a planning promise';
  });
  for(const reason of holds)console.error('HOLD:',reason);
  if(holds.length){console.error('Phase 1 stays active. No final, score, public address or later phase is approved.');return false;}
  console.log('PASS: Phase 1 evidence on the inspected pins; does not approve any later phase, public address or final render.');return true;
}
