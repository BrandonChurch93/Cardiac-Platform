// Read the original browser evidence. This does not start a browser, paint a
// frame or promote the tested build. Supply its already-built checkout.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import sharp from 'sharp';
import {staticFingerprint} from './static-fingerprint.mjs';

const handoff=process.argv.includes('--handoff'),args=process.argv.slice(2).filter(s=>s!=='--handoff');
const product=resolve(args[0]??'.');
const root=resolve(args[1]??(handoff?'out/work/phase-2-evidence/handoff-footer/cf4-witness':'out/work/phase-2-evidence/intake-86c5a82/witness'));
const rev=handoff?'cf4a014d4e8a75129a09bac41cd06b0087cc62ce':'86c5a82bf440f4b1d8f11fc3a1e5e7892e8f6490';
const bundle=handoff?'d2a335c2fe7397cd1b6993fac8ec11e34a79dfebaafe88af9a0930c8b4393e6e':'bf9d0f588e63e5f2bccb99fa143a2dbe408090e0dfa86a8272e9331bda3d1996';
const sha=x=>createHash('sha256').update(x).digest('hex');
const read=p=>readFileSync(p), hash=p=>sha(read(p));
const git=(...args)=>execFileSync('git',['-C',product,...args],{encoding:'utf8'}).trim();
assert.equal(staticFingerprint(join(product,'dist')),bundle,'Wrong built product; do not roll this receipt to a newer bundle');
assert.equal(git('diff','--name-only',rev,'--','src/app','src/ui','src/engine','src/world/heart/*.ts','src/world/heart/*.glb','src/world/heart/*.field','src/copy','src/site','config/showcase.json'),'','Witnessed inputs changed');
const cfg=JSON.parse(read(join(product,'config/showcase.json'))),wall=JSON.parse(read(join(product,'src/engine/wall.json')));
const codes=[...cfg.screens,...cfg.site.sections].map(x=>x.code);
const paths=new Set();let images=0,changedDecisions=0;
const named=(str)=>{assert.match(str,/^[A-Za-z0-9][A-Za-z0-9._-]*$/);return str;};
async function image(dir,name,digest,width,height){
  const p=join(dir,named(name));assert(!paths.has(p),`Referenced twice: ${p}`);paths.add(p);
  const b=read(p);assert.equal(sha(b),digest,p);
  const m=await sharp(b).metadata();assert.deepEqual([m.format,m.width,m.height],['png',width,height],p);images++;
}
function report(relative,digest,kind='bound'){
  const p=join(root,relative);assert.equal(hash(p),digest,p);
  const r=JSON.parse(read(p));assert.equal(r.rev,rev);
  if(kind==='guide'){
    // This older guide recorder encodes its commit, worker URLs and original
    // pictures, not a dist digest. Do not invent a field in the original.
    const receipt=read('src/scenes/route-audit/'+(handoff?'phone-handoff-footer-cf4a014.md':'phone-action-zone-86c5a82.md')).toString();
    assert([rev,bundle,digest,...r.pictures.map(p=>p.sha256)].every(v=>receipt.includes(v)));
    assert.equal(hash('src/scenes/route-audit/guide-visitor.mjs'),'e44ddbd35e9ac02aa1fe73ec846d4aaeefbb21dbfac3452d6ecd719fcdba6c03');
    assert(r.workers.every(u=>/^\/assets\/worker-[\w-]+\.js$/.test(u)&&existsSync(join(product,'dist',u.slice(1)))));
  }else assert.equal(r.bundle??r.bundleSha256,bundle);
  assert(r.passed,p);return r;
}
const pins=handoff?{
  chart:'7f390adcb79e9117bcdbcf47bbf2af078e5d12e732bc4abe56ce715f42e13667',
  combined:'efd708f475ce59174debd714e92fc82f50a4d235f9ad7d95b6e6cfbd4912de27',
}:{
  chart:'899e0372eea12aad2877ab2cd112bf303de31b5017aa29e6e08bd891ed50400d',
  intake:'add4e3030b96430861dab95b3af21e15e3cf5da768f36b32e9dc561d8ef50889',
  'real-focus':'24d401c7ddd6bc83a0d5bcb11f6b39be4713415ecbd0306a55c9dbfe5e252934',
};
const choice=['Keep proposed outline','Hold for recheck'],target=['Review next flagged item','Keep/hold alternatives'];
const keys=['Start u','Start v','End u','End v'];
const safe=(rect,frame)=>assert(rect.l>=frame.l&&rect.t>=frame.t&&rect.r<=frame.r&&rect.b<=frame.b&&rect.r-rect.l>=44&&rect.b-rect.t>=44,'Button misses target size or safe edge');
const nine=hits=>{assert.equal(hits.length,9);assert(hits.every(x=>x===true));};
for(const [kind,digest] of Object.entries(pins)){
  const sub=handoff?(kind==='combined'?'intake':kind):`targeted/zone-86c5-${kind}`,r=report(`${sub}/audit.json`,digest);assert(r.measured);
  // The earlier cold-load run has a different historical harness version.
  const script='src/scenes/route-audit/phone-action-zone.mjs';
  if(kind==='intake')assert.equal(sha(execFileSync('git',['show',`9c8bccf05906cd95e4753e192b0582f5d6d83a92:${script}`])),r.harness);
  else assert.equal(hash(script),r.harness);
  assert.deepEqual(r.runs.map(t=>[t.w,t.h]),[[390,844],[375,667]]);
  for(const t of r.runs){
    assert.deepEqual(t.errors,[]);assert.deepEqual(t.faults,[]);
    for(const s of t.shots)await image(join(root,sub,String(t.w)),s.name+'.png',s.sha,t.w,t.h);
    if(kind==='chart'){
      const g=t.poses['fourth-point-natural-A'];
      assert.deepEqual(g.strokes,wall.planPaths.v2.map(line=>line.map(point=>point.join(',')).join(' ')));
      assert.equal(t.helperInk.map(l=>l.text).join(' '),'Tap the start and end on the chart, or enter both points above. Only this sketch changes.');
      for(const line of t.helperInk){
        assert(line.complete&&line.expected>0&&line.expected===line.visible&&line.expected===line.stable&&line.occluded===0);
        assert(line.letters.every(([,a,b])=>a>0&&a===b));
        assert(line.rect[3]<=g.dock.t&&line.rect[3]<=g.safe.b);
      }
      assert.deepEqual(t.hits.map(v=>v.label),[...keys,'Add line to sketch','Remove last line','Test this sketch']);
      for(const v of t.hits){assert(v.act&&v.allNineHits);if(keys.includes(v.label))assert(v.steps===0&&v.scroll===g.scroll);}
      continue;
    }
    for(const name of ['TW4-natural-B-actions','TW4-status007-canvas-center']){
      const g=t.poses[name];for(const label of target){const b=g.controls.find(c=>c.label===label);assert(b?.full&&b.enabled);safe(b.rect,g.safe);nine(b.hit);}
    }
    for(const m of [t.modalTouch,t.modalKeyboard]){
      assert(m.full);assert.deepEqual(m.buttons.map(x=>x.label),['Close dialog',...choice]);
      assert(m.ink.length===3&&m.ink.every(n=>n>0));
      for(const b of m.buttons){assert(!b.disabled);safe(b.rect,t.poses['TW4-status007-canvas-center'].safe);nine(b.hits);}
    }
    assert(t.finalAtlas&&t.resumeState.sameAtlas);assert.deepEqual(t.keyFocus,choice);
    for(const h of Object.values(t.headers))assert(h.samples>0&&h.changed===0&&h.repeat===0&&!h.leaks);
    if(kind==='intake'||kind==='combined'){
      assert.match(t.cold.heldPath,/^\/assets\/loadSlice-/);
      assert.deepEqual(t.cold.before,t.cold.after);assert(!t.cold.before.ready&&t.cold.ready.ready);
      for(const c of [t.cold.before,t.cold.ready]){
        assert.equal(c.remaining,'4');assert.deepEqual(c.rows,[]);assert.equal(c.flag,'A');
        assert.deepEqual(c.actual,[['Close dialog',false],...choice.map(name=>[name,!c.ready])]);
      }
    }
    if(kind==='real-focus'||kind==='combined'){
      assert.deepEqual(t.trials.map(v=>[v.id,v.choice,v.mode]),[['B',choice[0],'touch'],['B',choice[0],'keyboard'],['C',choice[1],'touch'],['C',choice[1],'keyboard']]);
      for(const v of t.trials){
        assert(v.changed&&v.beforeRow!==v.afterRow&&v.beforeRow.startsWith(v.id+' ·')&&v.afterRow.startsWith(v.id+' ·'));
        assert(v.beforeRow.includes('Reconstructed edge'));assert(v.afterRow.includes(v.id==='B'?'→ Proposed outline':'→ Held for recheck'));
        assert(v.samples.length>=2&&v.samples.every(s=>s.focused&&!s.disabled&&s.name===target[1]));
        assert(v.samples.at(-1).ready);changedDecisions++;
      }
    }
  }
}
if(handoff){
  const head=report('headers/audit.json','1b17dfa36c92b023f70632e6567b2dcdf8dc73a9c7b669a071f4c75941b66a99');
  assert.equal(head.harnessSha256,hash('src/scenes/route-audit/phone-chrome-witness.mjs'));
  assert.deepEqual(head.runs.map(r=>[r.size,r.viewport.width,r.viewport.height]),[['phone',390,844],['short',375,667]]);
  for(const row of head.runs){
    assert.deepEqual(row.faults,[]);assert.deepEqual(row.errors,[]);assert(row.demoControlOpened&&row.guideExited);
    const dir=join(root,'headers',row.size);
    for(const pic of row.pics)await image(dir,pic.label+'.png',pic.sha256,row.viewport.width,row.viewport.height);
    assert.deepEqual(row.edits.map(e=>e.k),keys);assert.deepEqual(row.edits.map(e=>e.value),['12','13','14','15']);
    for(const e of row.edits)assert(e.focused&&e.value===e.expected&&e.before===row.chart.scroll&&e.after===e.before);
    assert.deepEqual(Object.keys(row.rasters).sort(),['guide','handoff','plan']);
    for(const [surface,{A,B,measurement:m}] of Object.entries(row.rasters)){
      assert.deepEqual(A.header,B.header);assert.deepEqual(A.chip,B.chip);assert(A.chipHit&&B.chipHit);assert.equal(A.text,B.text);
      assert.equal(Math.abs(A.scroll-B.scroll),37);assert.equal(Math.abs(B.range[1]-A.range[1]),37);
      const [left,top,width,height]=A.header;
      const part=s=>sharp(join(dir,`${surface}-header-${s}.png`)).extract({left,top,width,height:height-1}).removeAlpha().raw().toBuffer();
      const [a,b,z]=await Promise.all(['A','B','A-repeat'].map(part));
      assert(a.equals(b)&&a.equals(z));assert(m.ink>=16&&m.background>=16&&!m.leaks&&m.changedPixels===0&&m.repeatPixels===0);
    }
  }
}
const region=handoff?'region-derived.json':'targeted/zone-86c5-region-derived.json',stored=read(join(root,region));
assert.equal(sha(stored),handoff?'8d34c7cc9d49b449b9edd42bcbb0954736c822285c2b63e4c33d9589f1596873':'5b00643a6f1f5d5baa00e4133bffd238cab85ccae1898bd5a558c2aefc7779dc');
const details=JSON.parse(stored);
const recomputed=execFileSync(process.execPath,['src/scenes/route-audit/outline-region-from-originals.mjs',join(root,handoff?'intake/audit.json':'targeted/zone-86c5-real-focus/audit.json')]);
assert.deepEqual(JSON.parse(recomputed),details);
assert(details.rows.every(v=>v.sampledPixels>0&&v.changedPixels===0&&v.firstRgb===v.returnedRgb));
const foldDir=handoff?'raw/full/footer-fold':'raw/focus-fold';
const standard=report(handoff?'raw/full/footer-standard/audit.json':'raw/focus-standard/audit.json',handoff?'0ea2370f4be6e4bfe9e041c3b52ed1168c80b659b1f297a2119d6b25608293a2':'e85c4c812ace93f471aad631e60e19232aee0b08527bc9ffe315c6f3637848be');
const fold=report(`${foldDir}/audit.json`,handoff?'05b1082ab18d8d5af5496bfd27e02547c4cb70c450abe4d7ef26236c2adcc6d0':'eea51bd8fc1f2f0dd700379a20436ab1acf77c6f7c7a7ee2b00f66e1db25a401');
for(const [set,dir] of [[standard,'broad'],[fold,foldDir]]){
  assert(!set.provenance);assert.deepEqual(set.errors,[]);
  for(const row of set.rows){
    assert.deepEqual(row.faults,[]);const [w,h]=[row.viewport.width,row.viewport.height];
    await image(join(root,dir,named(row.size)),named(row.code)+'.png',row.sha256,w,h);
    if(row.firstFold){
      const f=row.firstFold,k=cfg.cases.wren.channels[0];assert.deepEqual(f.faults,[]);
      assert.equal(f.term.text,k.name);assert.equal(f.definition.text,`${k.length.value} × ${k.width.value} ${k.width.unit}`);
      for(const field of [f.term,f.definition]){
        assert(field.fontPx>=15&&field.hitTest.points>0&&!field.hitTest.paintedCover);
        assert.deepEqual(field.blocked,[]);assert.deepEqual(field.clips,[]);
        assert(field.lines.length>0&&field.ink.length===field.lines.length&&field.ink.every(i=>i.complete&&i.ink>0));
        for(const box of field.lines)assert(box.left>=f.safe.left&&box.right<=f.safe.right&&box.top>=f.safe.top&&box.bottom<=f.safe.bottom);
      }
      assert(f.touch.openedModelLimits&&f.touch.swipes>0);assert.deepEqual(f.touch.faults,[]);
      assert.equal(new Set(f.touch.expected).size,10);assert.deepEqual([...f.touch.seen].sort(),[...f.touch.expected].sort());
    }
  }
}
assert.deepEqual(standard.rows.map(x=>x.size+'/'+x.code).sort(),Object.keys(cfg.layout.sizes).flatMap(s=>codes.map(c=>s+'/'+c)).sort());
assert.equal(new Set(standard.rows.map(x=>x.sha256)).size,184);
assert.deepEqual(fold.rows.map(x=>[x.code,x.firstFold.layout]),[['FI-4',[390,844]],['FI-4',[375,667]]]);
const dest=handoff?'raw/full/guide-visitor-cf4a014-native':'raw/guide-visitor-86c5a82-native';
const guide=report(`${dest}/audit.json`,handoff?'67aeb84b555b41b8c6e285094e21d9d290b5b389fb8d6e2e66951e78bb6d3449':'739b2b13770980ee38ffc8501bfb1ade1bbbd11e5954dc85688ff3c3e003033f','guide');
const o=guide.obs,g=cfg.guidedCase,steps=g.steps.flatMap(step=>step.screens);
assert.deepEqual(o.routes.map(e=>e.code),steps);
for(const e of o.routes)assert.equal(e.path,cfg.routes.app+cfg.screens.find(s=>s.code===e.code).address);
assert.deepEqual(o.captions,g.steps.map(step=>step.caption));assert.deepEqual(o.review,['4','3','2','1','0']);
assert(Math.abs(guide.activeMs/1000-g.seconds)<=g.toleranceSeconds);assert(Math.abs(guide.elapsedMs-guide.activeMs-guide.takeover.pausedMs)<2&&guide.takeover.pausedMs>0);
assert.deepEqual(o.lines,wall.planPaths.v2);assert.deepEqual(o.pointers.map(p=>p.uv),o.lines.flat());assert(o.pointers.every(p=>p.code==='PL-2'&&p.trusted===false));
assert.equal(guide.workers.length,2);
const [b,a,c]=['PL-1','PL-3','PL-4'].map(x=>o.results[x]),w=cfg.cases.wren;
assert.equal(b.selection,'none');assert.equal(a.selection,'sketch');assert.deepEqual(a.counts,c.counts);
assert.equal(+b.counts['Loops found'],w.twinTest.loopsFound.value);assert.equal(+a.counts['Loops found'],0);
for(const x of [b,a])assert.equal(+x.counts['Sites tested'],w.twinTest.pacingPoints.value);
assert.equal(+a.counts.Points,w.plans.v2.points.value);assert.equal(parseFloat(a.counts.Length),w.plans.v2.length.value);
assert(o.deliveryOpen&&o.submits===0&&guide.restore.sameCanvas&&guide.restore.returned==='IN-2'&&guide.restore.plan==='v1');
for(const list of [o.seenNonempty,guide.downloads,guide.downloadFiles,guide.outside,guide.errors,guide.requestsOtherThanRead])assert.deepEqual(list,[]);
const guideDir=join(root,dest);
if(existsSync(join(guideDir,'downloads')))assert.deepEqual(readdirSync(join(guideDir,'downloads')),[]);
else{
  // The newer ZIP omits the empty directory. Its signed-off original report
  // still records download events AND directory contents separately as [].
  assert(handoff);assert.deepEqual(readdirSync(guideDir).sort(),['audit.json',...guide.pictures.map(p=>p.file)].sort());
}
for(const p of guide.pictures)await image(join(root,dest),p.file,p.sha256,p.width,p.height);
assert.equal(guide.pictures[0].sha256,hash(join(root,handoff?'chart/390/fourth-point-natural-A.png':'targeted/zone-86c5-chart/390/fourth-point-natural-A.png')));
assert.equal(images,handoff?254:262);assert.equal(changedDecisions,8);
console.log(`Verified ${images} original PNGs (${images-188} targeted, 184 routes, 2 folds, 2 guide). Eight genuine outline changes; ${steps.length} guide routes in ${(guide.activeMs/1000).toFixed(4)} active seconds. The guide did not download; its result alone does not establish a signed post-download handoff or the native heart close-up.`);
