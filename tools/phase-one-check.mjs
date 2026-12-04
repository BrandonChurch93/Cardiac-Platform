import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync, lstatSync, mkdtempSync, readFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join} from 'node:path';
import {decodeProbeCode} from '../src/probe/code.js';
import {staticFingerprint} from './static-fingerprint.mjs';
import {guardScreenAggregate,reportCurrentSubchecks} from './current-screen-witness.mjs';
import {pins as resourcePins,validate as verifyResourceOriginals} from './resource-subjects.mjs';

const json=p=>JSON.parse(readFileSync(p,'utf8'));
const string=p=>readFileSync(p,'utf8');
const sha=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const kept=(group,name)=>`out/kept/phase-1-${group}/${name}`;
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const add=(a,b)=>a+b;
const sumSightings=(entries,key)=>entries.map(x=>x[key].matched).reduce(add,0);
const surfaceInputs=['src/world/heart/*.ts','src/world/heart/*.glb','src/world/heart/*.field'];
const nativeDir='kit/evidence/ordinary-native-fields', bodyPath='src/world/heart/cardiac-atlas.glb';
const ordinaryBody='923b5b90832dcd5384cbc1b065825c1869e57fdee1b482d86bc3a893395ae6bc';
const controlPng='298ef7ba5bb3c705b094492895b78bc41f2ec7add77d17dedbe3f201c5477b9f';
const controlSheet='788aa7ad1267fba8123b0c22228c729d345ee5ef145a4ffeefcbc0e78b177f7f';
const bracketRows=[
 [88,'c1b5708e17ca8772948f564b99439b4f8619a569a7dd296a5a8853e0949f06f3','578427f9c0f00fdac4617cff515dd55dbaa6f988dcf050e609684a9ffb958345','821084d1e8392e11e47b898c999ece71bf6bc07830204cf2e3471d2a69b75a03','fccd4a85e5935e4c0f73c619e715f1159ab8dbf85f1137fef13b435ea8751422'],
 [96,'b3141170d7c47fe29e8d33cb4b053a809574ebbc9d525f32a96667fd8d762434','520c7ea4336d56f8391667d48a0600931cd793bed206d22953c18a6f9b0e2a82','ad9c8b79b464f5a21627be28290331b04c37a1d7709d46a4a50843c87fb2bff9','a987a1ffef42acee70d6f79d248a9d92381281aa31a63c554690f13f5f8b9f10']];
const knownFailedBytes=new Set([controlPng,controlSheet,...bracketRows.flatMap(r=>r.slice(3))]);
const knownFailedRgba=new Set(['9ee616aaef2d32834db93221e99f52dfe7201ec0003ca3f1136a66c828b88d91','f20207868b59463cbf5ae10220bd5a7bb159337923e51a88f8299aa938ca8637','e5d083d556849e26edb2d8dcb2e8494616f7063e0f61939bb1f43ee8bd89ad83']);
export function guardFreshNativeRaster(decoded){
  assert.deepEqual(decoded.slice(0,3),['png',3840,2160]);assert.match(decoded[3],/^[a-f0-9]{64}$/);
  assert(!knownFailedRgba.has(decoded[3]),'Re-encoded failed ordinary native pixels are still a miss');
}
export function guardPrivateCaptureIdentity(p,original){
  const id=q=>q.image?.sha256??q.pngSha256,body=q=>q.glbSha256??q.sourceHashes?.[bodyPath];
  assert.equal(id(original),id(p),'Private capture has different image bytes');
  assert.equal(body(original),p.glbSha256,'Private capture was made on a different surface');
  assert.equal(original.revision??original.productPin,p.revision,'Private capture was made on a different source revision');
  assert.deepEqual(original.view,p.view,'Private capture was made at a different camera/field');
  assert.deepEqual(original.info,p.info,'Private capture settings or fixture differ');
  assert.deepEqual(original.errors,[]);assert.equal(original.info.tier,'final');
  assert.deepEqual([original.info.width,original.info.height,original.info.samples],[3840,2160,16]);
}
// New reviewed positives keep their existing visual/field/source checks. A receipt-only
// relabel is not a new native capture; the original is private, not a committed image.
export function guardFreshNativePixels(p,field,expectedBody){
  assert.equal(p.glbSha256,expectedBody,'Positive witness is not on the current surface');
  assert.equal(p.view.fieldWidthMm,field,'Positive field is not its captured width');
  for(const id of [p.image?.sha256,p.pngSha256,p.nativeCropSheetSha256,p.cropSheetSha256])
    assert(!knownFailedBytes.has(id),'Known failed ordinary native bytes cannot become a positive on any field or surface');
  const image=p.image?.sha256??p.pngSha256;assert.match(image,/^[a-f0-9]{64}$/);
  if(p.image&&p.pngSha256)assert.equal(p.image.sha256,p.pngSha256,'Conflicting native PNG identities');
  const path='out/work/phase-1-evidence/native-inspection/'+image+'.png';
  assert(existsSync(path),'Missing original private native PNG for positive witness');assert.equal(sha(path),image,'Positive original digest mismatch');
  // The producer's independently retained sidecar, not the mutable gate selector,
  // ties the original private PNG to the surface, source revision, settings and camera.
  guardPrivateCaptureIdentity(p,json(path.slice(0,-4)+'.capture.json'));
  const decoded=JSON.parse(execFileSync(process.execPath,['--input-type=module','-e',
    "import sharp from 'sharp';import{createHash}from'node:crypto';const x=sharp(process.argv[1]),m=await x.metadata();const b=await x.toColourspace('srgb').ensureAlpha().raw().toBuffer();console.log(JSON.stringify([m.format,m.width,m.height,createHash('sha256').update(b).digest('hex')]))",path],{encoding:'utf8'}));
  guardFreshNativeRaster(decoded);
}
// subjectSha reads one subject file by repository path. Default: the working tree.
function observedOrdinaryMisses(a,p,subjectSha=sha){
  const checked=(path,digest)=>{assert.equal(sha(path),digest,'Enrolled native bracket evidence changed: '+path);return json(path);};
  const original=checked('src/world/heart/diagnostics/e8dc96c-native.json','379831ae050af5cc951fa98d651583d5ff7d912d400b545d3f0a81b20c57ef06');
  assert.deepEqual(p,original,'Cannot relabel the enrolled 80 mm control');
  assert.deepEqual(a,checked('kit/evidence/phase-1-macro-03.json','eaba145de3dd8f3dfbf0106b484792693c4d0e2a7c91c47e96ddb31124b66cb5'),'Cannot relabel the enrolled visual assessment');
  const widths=[80];
  for(const [w,mh,vh,raw,sheet] of bracketRows){
    const m=checked(nativeDir+'/ordinary-'+w+'mm-machine.json',mh),v=checked(nativeDir+'/ordinary-'+w+'mm-verification.json',vh);
    assert.equal(m.sourceHashes[bodyPath],ordinaryBody);assert.equal(p.glbSha256,ordinaryBody);
    for(const [name,digest] of Object.entries(m.sourceHashes))assert.equal(subjectSha(name),digest,'Ordinary native evidence is from a different surface or capture setup: '+name);
    assert.deepEqual([m.image.sha256,v.rawPngSha256,m.cropSheetSha256,v.sheetSha256],[raw,raw,sheet,sheet]);
    assert.deepEqual([m.image.width,m.image.height,m.info.samples,m.info.frame,v.actualOrdinaryShellDraws,m.fixture.triangles],[3840,2160,16,18,16,149500]);
    assert.deepEqual(m.view,{...p.view,fieldWidthMm:w});assert.equal(v.widthMm,w);widths.push(w);
  }
  return 'Ordinary mounted 149,500-triangle shell: actual native visual misses at '+widths.join(', ')+' mm (3840×2160, 16 samples, F18, same +Z target). No passing field among these observed steps; not a continuous bound, hybrid result or film decision.';
}

// This is an allowlist of measured software, not an operator-selected profile.
// Include entry/build/routing inputs as well as the entire mounted source tree.
const mounted=['src','config','parts','cut/DEFAULT-GRID.json','public','index.html','vite.config.ts',
  'package.json','package-lock.json','vercel.json','tools/route-files.mjs','tools/validate.mjs','tools/credits.mjs'];
const productPaths=[...mounted,'vite.config.*','tsconfig*.json','.env*','.npmrc'];
const registry='parts/PARTS.json';
const measuredRegister='c58f51b9a3bd59757da45cccdaa9ce3c075b06c7ec7935817de7057b3a63ed91';
const closedRegister='59efc1f501cc1c99c8bf42b1ec9345748520064c72fa8c2c210163442aec1e51';
function checkRegisteredAdministration(rev){
  const blob=spec=>execFileSync('git',['show',spec+':'+registry]);
  const digest=b=>createHash('sha256').update(b).digest('hex');
  const mountedFields=b=>{
    const r=JSON.parse(b),hearts=r.parts.filter(p=>p.id==='heart-mesh');assert.equal(hearts.length,1);
    const [heart]=hearts;assert.equal(heart.state,'stand-in');assert.equal(heart.privateBuild.state,'fallback');
    assert.equal(heart.privateBuild.limit,3);delete heart.privateBuild;return r;
  };
  const baseline=blob(rev);assert.equal(digest(baseline),measuredRegister);const expected=mountedFields(baseline);
  assert.match(git('ls-tree','HEAD','--',registry),/^100644 blob /);
  assert.match(git('ls-files','--stage','--',registry),/^100644 [a-f0-9]+ 0\t/);
  const stat=lstatSync(registry);assert(stat.isFile()&&!(stat.mode&0o111),'Changed register type or mode');
  for(const b of [blob('HEAD'),blob(''),readFileSync(registry)]){
    // This is NOT a free-text exception: even a one-byte edit inside privateBuild
    // is unregistered. All other fields, including file rosters and baseline
    // asset hashes, must still equal the measured registry. Dist pin is unchanged.
    assert([measuredRegister,closedRegister].includes(digest(b)),'Unregistered parts register; no different mount');
    assert.deepEqual(mountedFields(b),expected,'Mounted part declarations changed');
  }
}
function unchangedMount(rev,allowReviewedRegister=false){
  const why='Visitor workload changed; measure every moving frame before any different mount';
  const paths=allowReviewedRegister?[...productPaths,':(exclude)'+registry]:productPaths;
  assert.equal(git('diff','--name-only',rev,'HEAD','--',...paths),'',why);
  assert.equal(git('diff','--name-only',rev,'--',...paths),'',why);
  // Do not ignore untracked entry points, local fixtures, or ignored .env overrides.
  assert.equal(git('ls-files','--others','--',...productPaths),'',why);
  // Git status/diff may trust the index (assume-unchanged or sparse checkout).
  // Read every enrolled blob from the working source, not just its tree entry.
  const entries=execFileSync('git',['ls-tree','-rz',rev,'--',...mounted],{encoding:'utf8'}).split('\0').filter(Boolean);
  for(const entry of entries){
    const [meta,path]=entry.split('\t'),[mode,type,id]=meta.split(' ');
    if(allowReviewedRegister&&path===registry){checkRegisteredAdministration(rev);continue;}
    assert(type==='blob'&&/^100(644|755)$/.test(mode)&&lstatSync(path).isFile(),why);
    const b=readFileSync(path),h=createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
    assert.equal(h,id,why+': '+path);
  }
}
// The rough-cut row is narrower than the protected suites. On the registered
// visitor build it requires all native primary stills and ordinary routes in
// and out at the three interaction sizes. It never certifies finished anatomy.
export function guardStandinRow(legacy){
  const measured='2c72b0e951bc6e79c3c9274ac654e6d35f2b19cd';
  if(spawnSync('git',['--no-replace-objects','merge-base','--is-ancestor',measured,'HEAD'],{stdio:'ignore'}).status!==0)return legacy();
  // This row replaces the legacy aggregate, which was the only caller that printed the
  // independent pacing, handoff, gallery and outline sub-check lines. Keep reporting
  // them here. Print-only: they cannot verify, hold or relabel this row.
  reportCurrentSubchecks('.');
  unchangedMount(measured);
  assert.equal(git('diff','--cached','--name-only',measured,'--',...productPaths),'','Staged stand-in inputs differ');
  const dist='6422a5a96269577727b887d99700b0de2517abbec6fe163adbed378c419a6d4b';
  assert.equal(staticFingerprint('dist'),dist,'Wrong live product distribution for registered stand-in visits');
  const root=process.env.CARDIAC_SELECTED_SCREEN_ROOT??'out/work/ordinary-selected-screen-originals';
  const proc=spawnSync('python3',['-B','tools/ordinary_standin_row.py','.','dist',root],{encoding:'utf8',env:{...process.env,GIT_NO_REPLACE_OBJECTS:'1'},maxBuffer:4<<20});
  if(proc.error)throw proc.error;
  const r=JSON.parse(proc.stdout||'{}');
  assert.equal(proc.status,0,r.reason??'Selected stand-in reader did not complete');
  assert.equal(r.subject,measured);assert.equal(r.dist,dist);assert.equal(r.eligibleForLeadReview,true);
  const cfg=json('config/showcase.json'),codes=[...cfg.screens,...cfg.site.sections].map(s=>s.code).sort();
  for(const size of Object.keys(cfg.layout.sizes)){
    assert.deepEqual(Object.keys(r.cells[size]).sort(),codes);
    for(const [code,c] of Object.entries(r.cells[size])){
      assert.equal(c.rendered,'study');assert.deepEqual(c.actorFaults,code==='S-1'?['Demo data chip is not visible']:[]);
    }
  }
  const app=Object.keys(r.addresses).filter(k=>k.startsWith('/app/'));
  assert.equal(app.length,48);assert.equal(new Set(app.map(p=>r.addresses[p].code)).size,cfg.screens.length);
  const chapters=cfg.site.sections.map(({code},i)=>i===0?'/':'/#'+code.toLowerCase());
  for(const size of ['wide','tablet','phone']){
    const w=r.walks[size],edges=[...w['ordinary-ways'].edges,...w['local-demo-handoff'].edges];
    for(const addr of app)assert(edges.some(([a])=>a===addr)&&edges.some(([,b])=>b===addr),'Missing ordinary entry/exit: '+addr);
    for(const [i,p] of chapters.entries())assert.deepEqual(w.chapters.edges[i],[p,chapters[i+1]??'/app/cases/']);
  }
  assert.equal(r.closeUp,'not assessed');
  return '184 original primary views across four sizes (180 stock-clean, four reviewed S-1 disclosure-selector warnings); 48 app addresses and eight chapters through ordinary controls at wide, tablet and phone. Stand-ins only; protected journeys, device hardware and native tissue are separate.';
}
// No dist/source/subject/cap override. The only external input is a directory
// of private bytes, which cannot choose their own identity or workload.
export function guardResourceRow(legacy){
  const measured='2c72b0e951bc6e79c3c9274ac654e6d35f2b19cd';
  // Only the measured product and descendants with the very same mounted
  // inputs can use this registration. Never fall back on old receipts after
  // choosing this lineage. Historical branches retain their old readers.
  if(spawnSync('git',['--no-replace-objects','merge-base','--is-ancestor',measured,'HEAD'],{stdio:'ignore'}).status===0){
    unchangedMount(measured);
    assert.equal(git('diff','--cached','--name-only',measured,'--',...productPaths),'','Staged visitor workload differs from the measured product');
    assert.equal(staticFingerprint('dist'),'6422a5a96269577727b887d99700b0de2517abbec6fe163adbed378c419a6d4b',
      'Installed or staged distribution is not the measured product');
    const r=JSON.parse(execFileSync(process.execPath,['tools/phase-one-ordinary-resources.mjs'],{
      encoding:'utf8',stdio:['ignore','pipe','pipe'],env:{...process.env,CARDIAC_QA_PROFILE:'integrated',GIT_NO_REPLACE_OBJECTS:'1'}
    }));
    assert.equal(r.subject,measured);assert.equal(r.dist,staticFingerprint('dist'));
    const detail=r.scopes.map(s=>`${s.scope}: ${s.state}${s.reason?' ('+s.reason+')':''}`).join('; ');
    assert(r.complete,detail);assert(r.observedWithinCaps,'Measured resource ceiling exceeded: '+detail);
    assert(r.selectedHeadroomWithinCaps,'Selected resource headroom exceeds a ceiling: '+detail);
    const counts=r.scopes.map(s=>s.metrics.reduce((n,x)=>n+x.presentations,0)).join(' / ');
    return `ordinary probe, wide floor and Cases gallery: ${counts} recorded presentations; all measured peaks and selected headroom fit. Not independently witnessed; not a download, hardware-speed or native close-up result.`;
  }
  const pin=resourcePins.publicCommit,ancestor=git('merge-base',pin,'HEAD');
  if(ancestor!==pin){
    assert.equal(ancestor,git('rev-parse','HEAD'),'Unregistered visitor lineage');
    assert.equal(git('diff','--name-only','HEAD','--','kit/evidence'),'','Historical resource selector changed');
    unchangedMount('HEAD');return legacy();
  }
  unchangedMount(pin,true);
  const cfg=json('config/showcase.json'),canonical=JSON.parse(git('show',pin+':config/showcase.json'));
  assert.deepEqual(cfg.perf.budgets,canonical.perf.budgets,'Published policy changed; review and remeasure');
  const root=process.env.CARDIAC_CURRENT_RESOURCE_ROOT??'out/work/ordinary-current-resource-originals';
  const r=verifyResourceOriginals('dist',root);
  for(const key of ['artifact','ordinaryProbe','wideFloor','gallery','privateB4']){
    assert.equal(r[key].status,'verified',key+': '+(r[key].reason??'original evidence required'));
  }
  // Re-open native frame lists only against the independently enrolled digests.
  const original=(name,pin)=>{const b=readFileSync(join(root,name));assert.equal(createHash('sha256').update(b).digest('hex'),pin);return JSON.parse(b);};
  compareCurrentResourceLoads(cfg.perf.budgets,r.ordinaryProbe.evidence,r.privateB4.evidence,
    original('ordinary.raw.json',resourcePins.ordinaryRaw),original('floor.raw.json',resourcePins.floorRaw),
    original('gallery.raw.json',resourcePins.galleryRaw));
  return 'ordinary cold + 90 moving frames per tier; wide floor and gallery checked per presentation; private balanced F19 only. Provisional ceilings unchanged; no different mount, all-frame B4 or native FPS certified';
}

// Pure arithmetic after enrollment. No function result here enrolls evidence.
export function compareCurrentResourceLoads(policy,ordinary,b4,probe,floor,gallery){
  const fits=(value,cap,label)=>assert(Number.isSafeInteger(value)&&value>=0&&Number.isSafeInteger(cap)&&cap>0&&value<=cap,label+' exceeds or lacks its measured-tier ceiling');
  const draw=(calls,triangles,bytes,cap,label)=>{
    fits(calls,cap.maxDrawCalls,label+' calls');fits(triangles,cap.maxTriangles,label+' triangles');
    fits(bytes,cap.maxTextureMb*1e6,label+' logical image bytes');
  };
  const derived=(row,cap,label)=>{for(const k of ['maxDrawCalls','maxTriangles','maxTextureMb'])fits(row[k],cap[k],label+' '+k);};
  const targets=(t,b,cap,label)=>{
    const rows=Object.values(t);assert(rows.length);draw(rows.reduce((n,r)=>n+r.calls,0),rows.reduce((n,r)=>n+r.triangles,0),b,cap,label);
  };
  // For live branches only the observed backing/explicit allocation is known.
  // Use the ordinary headroom/rounding on that lower bound, NOT a fabricated
  // all-tier run or a projected allocation for some larger untested viewport.
  const live=(calls,triangles,bytes,cap,label)=>{
    draw(calls,triangles,bytes,cap,label);
    derived({maxDrawCalls:4*Math.ceil(1.25*calls/4),maxTriangles:10000*Math.ceil(1.25*triangles/10000),
      maxTextureMb:4*Math.ceil(1.30*bytes/4e6)},cap,label+' observed headroom');
  };
  const tiers=['low','balanced','high','ultra'];
  assert.deepEqual(probe.rows.map(v=>v.tier),tiers);assert.deepEqual(ordinary.rows.map(v=>v.tier),tiers);
  assert.deepEqual(probe.rows.map(v=>v.samples),[1,1,2,4]);assert.equal(ordinary.physicalFrames,364);
  for(const [i,v] of probe.rows.entries()){
    const cap=policy[v.tier],r=ordinary.rows[i];assert.deepEqual(r.publishedPolicyCeiling,cap);
    assert.equal(v.frames,91);let n=0;targets(v.cold,v.peakBytes,cap,v.tier+' cold');
    for(const s of v.warmSignatures){assert(Number.isSafeInteger(s.n)&&s.n>0);n+=s.n;targets(s.targets,v.peakBytes,cap,v.tier+' warm');}
    assert.equal(n,90);derived(r.derivedOrdinaryMinimum,cap,v.tier+' derived');
  }
  const cap=policy.balanced;
  for(const f of floor.frames){const t=Object.values(f.targets);assert(t.length);
    live(t.reduce((n,p)=>n+p.calls,0),t.reduce((n,p)=>n+p.triangles,0),f.framePeak,cap,'wide floor');} // includes intervening resize/exit frames
  for(const f of gallery.frames)live(...f.draws,f.imageHighWater,cap,'gallery'); // encode is NOT a draw; mini + restore are two
  // These two observed F19 draws are identical (checked by privateB4); this
  // extrapolation is NOT wide measured, NOT 90 moving frames and NOT mount permission.
  assert.deepEqual(b4.publishedBalancedPolicyCeiling,cap);draw(b4.calls,b4.triangles,b4.explicitPeakBytes,cap,'private B4 F19');
  derived(b4.derivedFromObservedF19Only,cap,'private B4 F19 derived');
}

// Replay measured receipts rather than starting another renderer. Changed product views
// must have fresh evidence, not a number typed into the config. Run from repository root.
export function checkPhaseOne(){
  const cfg=json('config/showcase.json'), log=json('kit/evidence/phase-1-checks.json'), holds=[];
  const line=(name,fn)=>{try{const message=fn();assert(!message||typeof message.then!=='function','A pending asynchronous result is not phase-one evidence');console.log(`VERIFIED: ${name}${message?` — ${message}`:''}`);}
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
  line('screen sweep',()=>guardStandinRow(()=>guardScreenAggregate(()=>{
    // Branch by software lineage BEFORE reading mutable receipt-selection flags.
    // Historical exact-version replays remain unchanged. Current layout is divisible;
    // the eight-line gate is not: missing protected journeys retain its one screen HOLD.
    const s=log.activeScreenReceipt?json(log.activeScreenReceipt):log.screens,count=cfg.screens.length+cfg.site.sections.length,n=count*Object.keys(cfg.layout.sizes).length;
    assert.equal(s.failed,0);assert.equal(n,s.uniqueCaptures);assert.deepEqual(Object.keys(s.cleanBySize).sort(),Object.keys(cfg.layout.sizes).sort());
    assert(Object.values(s.cleanBySize).every(x=>x===count));
    const receipt=string(s.receipt??`src/scenes/route-audit/${s.source.slice(0,7)}-receipt.md`);assert(receipt.includes(s.reportSha256));
    const channel=cfg.cases.wren.channels[0];
    const checkPhone=row=>{
      assert.equal(row.code,'FI-4');assert.deepEqual(row.faults,[]);
      const f=row.firstFold;assert(f,'Missing first-viewport evidence');
      assert.deepEqual(f.faults,[]);assert.equal(f.scrollY,0);assert.equal(f.scale,1);
      assert.equal(f.term.text,channel.name);assert.equal(f.definition.text,`${channel.length.value} × ${channel.width.value} ${channel.width.unit}`);
      for(const field of [f.term,f.definition]){
        assert(field.fontPx>=15&&field.hitTest.points>0&&!field.hitTest.paintedCover);
        assert.deepEqual(field.blocked,[]);assert.deepEqual(field.clips,[]);
        assert(field.lines.length>0&&field.ink.length===field.lines.length);
        assert(field.ink.every(i=>i.complete&&i.ink>0));
        for(const r of field.lines)assert(r.left>=f.safe.left&&r.right<=f.safe.right&&r.top>=f.safe.top&&r.bottom<=f.safe.bottom,'Finding crosses safe boundary');
      }
      assert(f.touch.openedModelLimits&&f.touch.swipes>0);assert.deepEqual(f.touch.faults,[]);
      assert.equal(new Set(f.touch.expected).size,10);assert.deepEqual([...f.touch.seen].sort(),[...f.touch.expected].sort());
    };
    // The full audit used to miss a visibly cut-off medical reading while every route loaded.
    // Keep an independently witnessed red->green receipt as well as a nominal page count.
    const fold=s.phoneRegression;assert(fold&&receipt.includes(fold.sha256)&&receipt.includes(fold.standardPhoneSha256),'Missing independent phone regression');
    assert.equal(git('diff','--name-only',s.source,'--',...surfaceInputs,'src/app','src/ui','src/copy','src/site'),'','Heart or screen source changed; re-audit the rendered routes');
    const replay=s.geometryReplay,base=`out/work/phase-1-evidence/${s.source.slice(0,7)}`,fresh=s.freshCapture;
    if(fresh){
      for(const h of Object.values(fresh))assert(receipt.includes(h),'Missing changed-input witness provenance');
      assert.equal(sha('src/scenes/route-audit/screens.mjs'),fresh.checkerSha256);
      assert.equal(sha('src/scenes/route-audit/phone-fold.mjs'),fresh.foldCheckerSha256);
      assert.equal(staticFingerprint(),fresh.bundleSha256,'The actual built product differs from the native screen witness');
      assert(existsSync(`${base}-layout.json`)&&existsSync(`${base}-phone-checked.json`),'Restore both original private reports');
    }
    if(replay){
      for(const h of [replay.standardRawSha256,replay.focusedRawSha256,replay.checkerSha256,replay.foldCheckerSha256])assert(receipt.includes(h),'Missing replay provenance in published text receipt');
      assert.equal(sha('src/scenes/route-audit/screens.mjs'),replay.checkerSha256);
      assert.equal(sha('src/scenes/route-audit/phone-fold.mjs'),replay.foldCheckerSha256);
    }
    // A changed checker may reuse the native files, but may neither replace them
    // nor erase the first checker’s failures. Check the original and the replay.
    const checkReplay=(a,suffix,originalHash,clean)=>{
      if(!replay)return;
      const path=`${base}-${suffix}-original.json`;assert.equal(sha(path),originalHash);
      const o=json(path);assert.equal(o.rev,s.source);assert.equal(o.clean,clean);
      assert.equal(a.bundleSha256,o.bundleSha256);assert.equal(a.browser,o.browser);
      assert.deepEqual(a.provenance,{rawAuditSha256:originalHash,rawClean:clean,retainedPngs:o.rows.length,newPngs:0,checkerSha256:replay.checkerSha256,foldCheckerSha256:replay.foldCheckerSha256});
      assert.deepEqual(a.disclosureControl,{open:[['Summary text','Summary cover'],['Body text','Body cover']],closed:[['Summary text','Summary cover']]});
      assert.deepEqual(a.rows.map(r=>[r.size,r.code,r.sha256,r.originalFaults]),o.rows.map(r=>[r.size,r.code,r.sha256,r.faults]));
    };
    const raw=`out/work/phase-1-evidence/${s.source.slice(0,7)}-layout.json`;
    if(existsSync(raw)){
      assert.equal(sha(raw),s.reportSha256);const a=json(raw);assert.equal(a.rev,s.source);assert(a.passed);
      if(fresh){assert.equal(a.bundleSha256,fresh.bundleSha256);assert(!a.provenance,'Fresh screen sweep must not be a geometry replay');}
      if(replay)checkReplay(a,'layout',replay.standardRawSha256,replay.standardRawClean);
      assert.deepEqual(a.errors,[]);assert.equal(a.clean,n);assert.equal(new Set(a.rows.map(x=>x.sha256)).size,n);
      const observed=new Set(a.rows.filter(x=>x.faults.length===0).map(x=>`${x.size}/${x.code}`));
      for(const size of Object.keys(cfg.layout.sizes))for(const {code} of [...cfg.screens,...cfg.site.sections])assert(observed.has(`${size}/${code}`));
      const nominal=a.rows.find(r=>r.size==='phone'&&r.code==='FI-4');
      assert.equal(nominal.sha256,fold.standardPhoneSha256);checkPhone(nominal);
    }
    const checks=`out/work/phase-1-evidence/${s.source.slice(0,7)}-phone-checked.json`;
    if(existsSync(checks)){
      assert.equal(sha(checks),fold.sha256);const p=json(checks);
      if(fresh){assert.equal(p.bundleSha256,fresh.bundleSha256);assert(!p.provenance,'Focused phone proof must be newly captured');}
      if(replay)checkReplay(p,'phone',replay.focusedRawSha256,replay.focusedRawClean);
      assert.equal(p.rev,s.source);assert(p.passed);assert.deepEqual(p.errors,[]);assert.equal(p.rows.length,2);
      assert.deepEqual(p.rows.map(r=>r.firstFold.layout),fold.viewports);
      p.rows.forEach(checkPhone);
    }
    const open=s.separateVisualFaults??[];
    if(open.length){const faults=string('kit/FAULTS.md');assert(open.every(id=>faults.includes(id)));}
    if(s.targetedPhone){
      assert.equal(json(s.targetedPhone).after.bundleSha256,fresh.bundleSha256);
      execFileSync(process.execPath,['tools/verify-phone-chrome.mjs'],{stdio:'inherit'});
      execFileSync(process.execPath,['tools/verify-guided-receipt.mjs'],{stdio:'inherit'});
    }
    if(s.intakeClearance||s.handoffClearance){
      execFileSync(process.execPath,['tools/replay-intake-clearance.mjs',...(s.handoffClearance?['--handoff']:[])],{stdio:'inherit'});
      execFileSync(process.execPath,['tools/verify-guided-receipt.mjs'],{stdio:'inherit'});
    }
    if(s.handoffClearance)execFileSync(process.execPath,['tools/replay-handoff-row.mjs'],{stdio:'inherit'});
    if(s.dockClearance){
      // The former --handoff profile is deliberately pinned to cf4a014. It
      // remains reproducible; it is not evidence for the changed product.
      assert(!s.intakeClearance&&!s.handoffClearance&&!s.targetedPhone);
      const inputs=json(s.dockClearance),root='out/work/phase-2-evidence/phone-paint',dock=join(root,'dock-6bb95bd');
      assert.equal(inputs.revision,s.source);assert.equal(inputs.bundle,fresh.bundleSha256);assert.equal(inputs.broad,s.reportSha256);
      assert.equal(inputs.fold,fold.sha256);assert.equal(inputs.guide,s.guidedReceipt.rawSha256);
      const run=(script,...args)=>execFileSync(process.execPath,[script,...args],{stdio:'inherit'});
      run('tools/verify-dock-intake.mjs',join(dock,'intake'));
      run('tools/replay-dock-regressions.mjs','.',dock);
      run('tools/verify-guided-receipt.mjs',join(dock,'guide'));
      run('src/scenes/manual-case-audit/pill/verify-dock.mjs');
      run('tools/replay-download-press.mjs',join(dock,'pill'),'.','6bb9','df1c384900a8931bab4bd7813a3084253a905008','dock',join(root,'first-327bc26/pill'));
    }
    if(s.firstCopyClearance){
      assert.equal(log.activeScreenReceipt,'kit/evidence/phase-1-first-copy-inputs.json');
      assert.equal(s.source,'87ae0ac3ce50e75eca877d72ab8233b4231ef5c2');
      assert(!s.targetedPhone&&!s.intakeClearance&&!s.handoffClearance&&!s.dockClearance&&!s.geometryReplay);
      execFileSync(process.execPath,['tools/replay-first-copy-suite.mjs'],{stdio:'inherit'});
    }
    if(s.safeDisclosureClearance){
      assert.equal(log.activeScreenReceipt,'kit/evidence/phase-1-safe-disclosure-inputs.json');
      assert.equal(s.source,'852b2f0d20cc6a540f9bf254e2a53554dde844f4');
      assert(!s.targetedPhone&&!s.intakeClearance&&!s.handoffClearance&&!s.dockClearance&&!s.firstCopyClearance&&!s.geometryReplay);
      assert.deepEqual(open,['UI-015']);
      execFileSync(process.execPath,['tools/replay-safe-disclosure-suite.mjs'],{stdio:'inherit'});
    }
    if(s.atlasRingClearance){
      assert.equal(log.activeScreenReceipt,'kit/evidence/phase-1-atlas-ring-inputs.json');
      assert.equal(s.source,'3a82540702d48a56da9f19ab3f376d6b2c341589');
      assert(!s.targetedPhone&&!s.intakeClearance&&!s.handoffClearance&&!s.dockClearance&&!s.firstCopyClearance&&!s.safeDisclosureClearance&&!s.geometryReplay);
      assert.deepEqual(open,[]);
      execFileSync(process.execPath,['tools/replay-safe-disclosure-suite.mjs','--atlas-ring'],{stdio:'inherit'});
    }
    // Historical green geometry/field checks are useful but cannot certify
    // text they never inspected. Keep the screen gate red on a witnessed miss.
    const outstanding=s.openRequiredPhoneEvidence??[];
    for(const f of outstanding)assert(open.includes(f.fault)&&f.reason,'Untracked required phone check');
    assert(!outstanding.length,outstanding.map(f=>`${f.fault}: ${f.reason}`).join(' / '));
    return `${n} separately hashed captures; complete first channel reading independently checked on two phone sizes${open.length?`; separate visual defects ${open.join(', ')} are NOT cleared by this sweep`:''}${s.targetedPhone||s.handoffClearance||s.dockClearance?'; chart fields and fixed headers independently checked against original pixels and touch edits':''}${s.handoffClearance||s.dockClearance?'; signed local download and complete working-copy row independently verified on both phones (the short checklist still scrolls)':''}${s.dockClearance?'; native touch/keyboard press, outline note, both contours, active dialog controls and real-time guide rechecked on this bundle':''}`;
  })));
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
  line('all-frame visitor limits',()=>guardResourceRow(()=>{
    const r=json(log.visitorBudgetReceipt);assert.equal(sha(log.visitorBudgetReceipt),log.visitorBudgetReceiptSha256);
    const raw=`out/work/phase-1-evidence/${r.subject.slice(0,7)}-budget-raw.json`;if(existsSync(raw))assert.equal(sha(raw),r.rawSha256);
    assert.equal(r.offlineValidation,'PASS');assert.equal(r.framesRequested,cfg.perf.probeFrames);
    if(log.activeScreenReceipt==='kit/evidence/phase-1-atlas-ring-inputs.json'){
      const inputs=json(log.activeScreenReceipt);
      assert.equal(r.subject,inputs.source);assert.equal(r.distTreeSha256,staticFingerprint());
      assert.equal(r.distTreeSha256,inputs.freshCapture.bundleSha256);
      assert.equal(sha(raw),r.rawSha256,'Original four-tier telemetry is required for this visitor');
      const tmp=mkdtempSync(join(tmpdir(),'cardiac-budget-')),out=join(tmp,'receipt.json');
      try{
        execFileSync(process.execPath,['src/scenes/visitor-budget/reconcile.mjs',raw,out],{stdio:'ignore'});
        assert.equal(sha(out),log.visitorBudgetReceiptSha256,'Independent replay must reproduce the entire canonical file');
      }finally{rmSync(tmp,{recursive:true,force:true});}
      execFileSync(process.execPath,['tools/replay-atlas-resources.mjs'],{stdio:'inherit'});
    }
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
  }));
  line('passing native close-up on the current surface',()=>guardNativeCloseUp(cfg,log));
  for(const reason of holds)console.error('HOLD:',reason);
  if(holds.length){console.error('Phase 1 stays active. No final, score, public address or later phase is approved.');return false;}
  console.log('PASS: Phase 1 evidence on the inspected pins; does not approve any later phase, public address or final render.');return true;
}
export function guardNativeCloseUp(cfg,log,subjectSha=sha){
    const a=json(log.closeUpAssessment),p=json(join(dirname(log.closeUpAssessment),a.receipt));
    assert.equal(p.revision,a.revision);assert.equal(p.info.samples,cfg.capture.tiers.final.samples);
    const image=p.image??{width:p.info.width,height:p.info.height,sha256:p.pngSha256};
    assert.match(image.sha256,/^[a-f0-9]{64}$/);assert.deepEqual([image.width,image.height],[cfg.formats.final.width,cfg.formats.final.height]);
    let wider='';
    if(a.visualResult!=='pass'&&log.rejectedWiderEnvelope){
      const e=log.rejectedWiderEnvelope, r=json(e.receipt);
      assert.equal(sha(e.receipt),e.sha256,'Wider camera receipt changed');
      assert.equal(r.specimen,e.specimen);
      // Only explain this hold using the matching geometry. A future native
      // pass is not gated by a negative camera study on an earlier specimen.
      if(r.glbSha===p.glbSha256&&r.glbSha===sha('src/world/heart/cardiac-atlas.glb')){
        assert(r.widths.every(w=>w>p.view.fieldWidthMm));
        assert.equal(r.search.coarseFull+r.search.refineFull+r.search.deepFull,0);
        assert.equal(r.finalists.length,0);
        wider=` No wider tissue-only candidate in ${r.search.coarsePoses} coarse and ${r.search.refinePoses} refined camera evaluations; a finite geometry test, not a render.`;
      }
    }
    if(a.visualResult!=='pass'||!Number.isFinite(a.narrowestPassingMm)||a.narrowestPassingMm<=0){
      // Bind by source lineage and the actual historical selection, never an operator's
      // optional "enable bracket" flag. Other specimens do not inherit these misses.
      const current=git('merge-base','b4e97212ca99f480a373ee3c8d57efe69eb24f28','HEAD')==='b4e97212ca99f480a373ee3c8d57efe69eb24f28';
      if(current)assert.equal(p.glbSha256,sha(bodyPath),'Selected negative witness is not on the mounted surface; do not transfer a field');
      if(current&&p.glbSha256===ordinaryBody){
        if(log.closeUpAssessment==='kit/evidence/phase-1-macro-03.json'||p.pngSha256===controlPng||p.image?.sha256===controlPng)
          assert.fail(observedOrdinaryMisses(a,p,subjectSha)+wider);
        // A later inspected miss may legitimately be the latest measurement.
        // Never allow changing only selector/metadata to invent another observed step.
        assert.equal(a.visualResult,'fail');guardFreshNativePixels(p,p.view.fieldWidthMm,sha(bodyPath));
      }
      assert.fail(`No passing field: last inspected ${p.view.fieldWidthMm} mm / ${image.width}×${image.height} / ${p.info.samples} samples. ${a.visualResult}.${wider}`);
    }
    guardFreshNativePixels(p,a.narrowestPassingMm,sha(bodyPath));
    assert.equal(cfg.film.closeUp.minFieldMm,a.narrowestPassingMm);assert.equal(p.view.fieldWidthMm,a.narrowestPassingMm);
    assert.equal(sha('src/world/heart/cardiac-atlas.glb'),p.glbSha256);assert.deepEqual(p.errors,[]);
    assert.equal(git('diff','--name-only',a.revision,'--',...surfaceInputs,'src/core','src/main.ts'),'','Heart or capture code changed since the macro witness');
    return 'the actual inspected field, not a planning promise';
}
